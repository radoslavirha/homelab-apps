---
type: component
component: "@radoslavirha/http-provider"
description: "Framework-agnostic HTTP clients with pluggable auth strategies and resilience, built from a Zod-validated configuration."
tags: [http-client, auth, resilience, config]
---

# @radoslavirha/http-provider

Framework-agnostic HTTP provider: auth-aware, resilience-capable clients built from a typed, Zod-validated configuration.

Deliberately has **no logging** — see [`@radoslavirha/tsed-http-provider`](../tsed-http-provider) for Ts.ED wiring that adds redacted request/response logging on top.

## Features

- **Multiple auth strategies**: none, Kubernetes service account, token exchange, JWT self-signed, API key
- **Get/set separation**: auth strategy _gets_ credentials; transport config _sets_ them on requests
- **Credential-to-header mapping**: a transport entry names the `credential` it carries, with optional `prefix`/`suffix` — no templating syntax, so no config renderer can eat it
- **Static values**: API keys, bearer tokens, or any fixed header/query param go directly in `transport`
- **Redirects**: the headers of `transport`, and of a token request, are not sent on when a redirect leads to another origin
- **Resilience policy** integration (timeout, retry, circuit breaker) with configurable retriable statuses
- **No replayed writes** — `POST` and `PATCH` are not retried unless the call says `retry: true`; any call can opt out with `retry: false`
- **401 retry** — on a 401 response, credentials are invalidated and one retry is attempted automatically
- **Credential single-flight** — concurrent cold/expired auth fetches share one in-flight acquisition per strategy
- **Transport-neutral client** — `HttpClient` is this package's own contract, not a third-party client's API
- **Zero framework dependency** — works in any Node.js 24+ project

## Installation

```bash
pnpm add @radoslavirha/http-provider
```

## Quick Start

```ts
import { HttpProviderFactory, AuthStrategy } from '@radoslavirha/http-provider';

enum ExternalApi {
  QRManager = 'QR_MANAGER',
  MiotBridge = 'MIOT_BRIDGE',
}

const factory = new HttpProviderFactory({
  [ExternalApi.QRManager]: { baseURL: 'http://qr-manager.svc.cluster.local' },
  [ExternalApi.MiotBridge]: {
    baseURL: 'http://miot-bridge.svc.cluster.local',
    auth: {
      strategy: AuthStrategy.KubernetesServiceAccount,
      transport: {
        headers: [{ name: 'Authorization', credential: 'value', prefix: 'Bearer ' }],
      },
    },
  },
});

const qrClient = factory.get(ExternalApi.QRManager);     // HttpClient
const { items } = await qrClient.get('/qr-codes');       // resolves to the body
```

## Config Schema Integration

Use `createProvidersSchema` to embed HTTP provider config inside your own Zod config schema:

```ts
import { createProvidersSchema } from '@radoslavirha/http-provider';

enum ExternalApi {
  QRManager = 'QR_MANAGER',
}

const HttpProvidersSchema = createProvidersSchema(Object.values(ExternalApi));

const AppConfigSchema = z.object({
  server: z.object({ httpPort: z.number() }),
  providers: HttpProvidersSchema,
});
```

## Usage Examples

### 1. No auth (omit `auth` or explicit `strategy: none`)

```json
{
  "qr-manager": {
    "baseURL": "http://qr-manager.svc.cluster.local"
  }
}
```

### 2. Static API key — query param

```json
{
  "weather-api": {
    "baseURL": "https://api.openweathermap.org",
    "auth": {
      "transport": {
        "queryParams": [{ "name": "appid", "value": "YOUR_API_KEY" }]
      }
    }
  }
}
```

### 3. Static API key — header

```json
{
  "some-api": {
    "baseURL": "https://api.example.com",
    "auth": {
      "transport": {
        "headers": [{ "name": "X-Api-Key", "value": "my-api-key" }]
      }
    }
  }
}
```

### 4. Static Bearer token header

```json
{
  "some-api": {
    "baseURL": "https://api.example.com",
    "auth": {
      "transport": {
        "headers": [{ "name": "Authorization", "value": "Bearer my-static-token" }]
      }
    }
  }
}
```

### 5. Multiple static headers + query params combined

```json
{
  "some-api": {
    "baseURL": "https://api.example.com",
    "auth": {
      "transport": {
        "headers": [
          { "name": "X-Client-Id", "value": "client-abc" },
          { "name": "X-Client-Secret", "value": "secret-xyz" }
        ],
        "queryParams": [{ "name": "version", "value": "2" }]
      }
    }
  }
}
```

### 6. Kubernetes service account — zero config (defaults)

Uses `/var/run/secrets/kubernetes.io/serviceaccount/token` by default.

```json
{
  "internal-api": {
    "baseURL": "http://internal-api.svc.cluster.local",
    "auth": {
      "strategy": "kubernetes-service-account",
      "transport": {
        "headers": [{ "name": "Authorization", "credential": "value", "prefix": "Bearer " }]
      }
    }
  }
}
```

### 7. Kubernetes service account — custom token path

```json
{
  "internal-api": {
    "baseURL": "http://internal-api.svc.cluster.local",
    "auth": {
      "strategy": "kubernetes-service-account",
      "tokenPath": "/run/secrets/my-sa/token",
      "transport": {
        "headers": [{ "name": "Authorization", "credential": "value", "prefix": "Bearer " }]
      }
    }
  }
}
```

### 8. Token exchange — POST with JSON body

`tokenExtractor` maps a dot-notation path from the response to a named credential.  
The string shorthand `"access_token"` is equivalent to `[{ "field": "access_token", "as": "value" }]`.

```json
{
  "my-api": {
    "baseURL": "http://my-api.svc.cluster.local",
    "auth": {
      "strategy": "token-exchange",
      "request": {
        "method": "POST",
        "url": "http://auth.svc.cluster.local/token",
        "body": { "grant_type": "client_credentials", "scope": "read" }
      },
      "tokenExtractor": "access_token",
      "transport": {
        "headers": [{ "name": "Authorization", "credential": "value", "prefix": "Bearer " }]
      }
    }
  }
}
```

`expiresIn` (optional) is the dot-notation path to the token lifetime in seconds, e.g. `"expires_in"`.
When set, the cached token counts as missing `expiryMargin` seconds (default `30`) before it expires,
so the next call fetches a new one instead of being refused with `401`. Without it the token is cached
until the upstream answers `401`. The `401` → invalidate → single retry stays as the fallback.

### 9. Token exchange — GET with Basic Auth header

Static transport on the auth request itself (passed via `headers`/`queryParams` fields at the auth level).

```json
{
  "my-api": {
    "baseURL": "http://my-api.svc.cluster.local",
    "auth": {
      "strategy": "token-exchange",
      "request": {
        "method": "GET",
        "url": "http://auth.svc.cluster.local/token",
        "headers": [{ "name": "Authorization", "value": "Basic dXNlcjpwYXNz" }]
      },
      "tokenExtractor": "token",
      "transport": {
        "headers": [{ "name": "X-Token", "credential": "value" }]
      }
    }
  }
}
```

### 10. Token exchange — multiple extracted values

```json
{
  "my-api": {
    "baseURL": "http://my-api.svc.cluster.local",
    "auth": {
      "strategy": "token-exchange",
      "request": {
        "method": "POST",
        "url": "http://auth.svc.cluster.local/token",
        "body": {}
      },
      "tokenExtractor": [
        { "field": "access_token", "as": "accessToken" },
        { "field": "refresh_token", "as": "refreshToken" }
      ],
      "transport": {
        "headers": [
          { "name": "Authorization", "credential": "accessToken", "prefix": "Bearer " },
          { "name": "X-Refresh-Token", "credential": "refreshToken" }
        ]
      }
    }
  }
}
```

### 11. JWT self-signed — RS256 from file (minimal)

```json
{
  "my-api": {
    "baseURL": "http://my-api.svc.cluster.local",
    "auth": {
      "strategy": "jwt-self-signed",
      "algorithm": "RS256",
      "key": { "source": "file", "path": "/run/secrets/jwt/private.pem" },
      "transport": {
        "headers": [{ "name": "Authorization", "credential": "value", "prefix": "Bearer " }]
      }
    }
  }
}
```

### 12. JWT self-signed — HS256 shared secret inline

```json
{
  "my-api": {
    "baseURL": "http://my-api.svc.cluster.local",
    "auth": {
      "strategy": "jwt-self-signed",
      "algorithm": "HS256",
      "key": { "source": "value", "value": "my-shared-secret" },
      "transport": {
        "headers": [{ "name": "Authorization", "credential": "value", "prefix": "Bearer " }]
      }
    }
  }
}
```

### 13. JWT self-signed — with additional claims

```json
{
  "my-api": {
    "baseURL": "http://my-api.svc.cluster.local",
    "auth": {
      "strategy": "jwt-self-signed",
      "algorithm": "RS256",
      "key": { "source": "file", "path": "/run/secrets/jwt/private.pem" },
      "claims": {
        "iss": "miot-bridge",
        "sub": "miot-bridge",
        "aud": "qr-manager",
        "exp": 900,
        "additionalClaims": { "role": "service" }
      },
      "transport": {
        "headers": [{ "name": "Authorization", "credential": "value", "prefix": "Bearer " }]
      }
    }
  }
}
```

### 14. With resilience retry config

Retries are opt-in — set `resilience.retry.count` above `0` to enable retry attempts.

```json
{
  "flaky-api": {
    "baseURL": "http://flaky-api.svc.cluster.local",
    "resilience": {
      "retry": {
        "count": 5,
        "backoffMs": 500
      }
    }
  }
}
```

### 15. Custom retriable status codes

`retriableStatusCodes` **replaces** the default set, so list every status you want treated as
transient — here the defaults plus `429` (rate limited) and `408` (request timeout):

```json
{
  "throttled-api": {
    "baseURL": "http://throttled-api.svc.cluster.local",
    "resilience": {
      "retry": { "count": 3, "backoffMs": 500 },
      "circuitBreaker": {}
    },
    "retriableStatusCodes": [500, 502, 503, 504, 429, 408]
  }
}
```

### 16. Full resilience — timeout, retry and circuit breaker

```json
{
  "spec-api": {
    "baseURL": "http://spec-api.svc.cluster.local",
    "resilience": {
      "timeout": { "ms": 3000 },
      "retry": { "count": 2, "backoffMs": 250 },
      "circuitBreaker": { "threshold": 0.5, "halfOpenAfterMs": 10000 }
    }
  }
}
```

### 17. Runtime passthrough pattern (no strategy, per-request header)

Omit `auth` and set headers on each request manually when the caller owns the credentials:

```ts
const client = factory.get('some-api');
const response = await client.get('/resource', {
  headers: { Authorization: `Bearer ${callerToken}` },
});
```

### 18. API key from a file or the environment

A workaround for an upstream with no IdP to issue tokens. Where there is one, use
`token-exchange` or `kubernetes-service-account`: those send a token that expires.

```json
{
  "internal-api": {
    "baseURL": "http://internal-api:4000",
    "auth": {
      "strategy": "api-key",
      "key": { "source": "file", "path": "/run/secrets/internal_api_key" }
    }
  }
}
```

The default transport is `Authorization: Bearer <key>`; set `transport` to send it elsewhere, with
`"credential": "value"`. A key file is read on every request, without its surrounding whitespace, so
a replaced file is picked up with no restart. `{ "source": "value", "value": "…" }` carries the key in
the configuration, for an environment variable override. An empty `path` or `value` is a configuration
error, and an empty key file fails the request.

## Auth Strategy Reference

| Strategy | Value | Description |
|---|---|---|
| `AuthStrategy.None` | `"none"` | No credential acquisition; transport applies static values only |
| `AuthStrategy.KubernetesServiceAccount` | `"kubernetes-service-account"` | Reads SA token from file; re-reads on invalidation |
| `AuthStrategy.TokenExchange` | `"token-exchange"` | Calls an auth endpoint (GET/POST); caches response (optionally until `expiresIn`) |
| `AuthStrategy.JwtSelfSigned` | `"jwt-self-signed"` | Generates a signed JWT locally using `jose`; caches until near expiry |
| `AuthStrategy.ApiKey` | `"api-key"` | Sends a static key from the configuration or a file (read on every request). A workaround for when there is no IdP |

`TokenExchange` and `JwtSelfSigned` use single-flight acquisition: when credentials are missing
or expired, concurrent calls share one in-flight refresh. `invalidate()` clears the cache and
starts a new cache epoch so stale in-flight completions cannot overwrite newer refresh cycles.

## Transport Placeholder Interpolation

Strategy credentials are a `Record<string, string>`. A transport entry names one of them in its `credential` field, and `prefix`/`suffix` wrap the value. Several entries name several credentials, so one token response can put an access token in one header and a refresh token in another:

```jsonc
"tokenExtractor": [
    { "field": "token",         "as": "access" },
    { "field": "refresh_token", "as": "refresh" }
],
"transport": {
    "headers": [
        { "name": "Authorization",   "credential": "access", "prefix": "Bearer " },
        { "name": "X-Refresh-Token", "credential": "refresh" }
    ]
}
```

For single-value strategies (k8s SA, JWT self-signed, API key, shorthand token exchange) the credential is always exposed as `value`.

A **static** entry keeps the plain `value` field instead — for a fixed API key under `strategy: none`, where no credential is produced at request time.

An entry naming a credential the strategy did not produce, or produced empty, **throws** rather than sending a bare prefix: `Authorization: Bearer ` would come back as a `401` from the far end and read like a genuine refusal.

There is deliberately **no template syntax**. It could express one thing more — two credentials inside a single value — that nothing used, and it cost a placeholder that a downstream config renderer may claim. These files are rendered by ESO with Go templates, whose `{{ }}` is exactly that syntax — the renderer would consume the placeholder before this code saw it.

For multi-field token exchange, use `as` to name each field → reference by that name in transport.

## Resilience Reference

`resilience` is **entirely optional** — omit it and requests run unwrapped. Provide it and every
request is routed through a [`@radoslavirha/resilience`](../resilience) policy composed as
**retry → circuit breaker → timeout**. Each section is independently optional; see that
package's README for the full option table and defaults.

| Entry field | Default | Meaning |
|---|---|---|
| `resilience.timeout.ms` | `5000` | Per-attempt budget. Aborts the request and rejects with `TaskCancelledError`. |
| `resilience.retry.count` | `0` | Additional attempts after the first. **Retry is off by default.** |
| `resilience.retry.backoffMs` | `250` | Constant delay between attempts. |
| `resilience.circuitBreaker` | — | Omit to disable; `{}` enables it with defaults. |
| `retriableStatusCodes` | `[500, 502, 503, 504]` | Statuses treated as transient. **Replaces** the default list when set. |

### What counts as a transient failure

Retry and the circuit breaker act on the same set of failures:

- a response whose status is in `retriableStatusCodes`, or
- a network error (no response received).

Everything else — 4xx responses, non-axios errors thrown from an interceptor, and cancellations
(`ERR_CANCELED`, i.e. our own timeout or an aborted caller signal) — is **not** retried and does
not trip the breaker.

### Which requests are retried

A failed request may still have taken effect upstream — the write committed, then the answer
was lost to a 502 or a reset connection — and sending it again is a second write. So
`resilience.retry` replays only what is safe to repeat:

| Request | Retried? |
|---|---|
| `GET`, `HEAD`, `OPTIONS`, `QUERY`, `PUT`, `DELETE` (idempotent, RFC 9110 §9.2.2) | yes |
| `POST`, `PATCH` | no |
| any method with `retry: true` / `retry: false` | as the call says |
| the token-exchange request | yes — it only mints a token |

A request that is not retried still runs under the timeout, and the circuit breaker still
counts its failure. Pass `retry: false` where a replay is not harmless whatever the method — a
`PUT` or `DELETE` conditional on a version would come back `409`/`404` for a write that
succeeded — and `retry: true` on a `POST` that is a pure function of its input:

```ts
await client.put('/documents', body, { retry: false });   // conditional write: send it once
await client.post('/api/embed', body, { retry: true });   // embedding: safe to repeat
```

### Cancellation

The policy's `AbortSignal` is threaded into the axios adapter, and a `signal` passed on the
request becomes the policy's parent signal. Both a timeout and a caller cancellation therefore
abort the underlying connection:

```ts
const client = factory.get('spec-api');
await client.get('/spec', { signal: requestSignal });
```

### Relationship to the 401 retry

The automatic single retry on a `401` response is a separate auth concern and is **always
active** when an auth strategy is configured — it is unrelated to `resilience.retry` and is not
governed by `retriableStatusCodes` or `retry: false`. A `401` means the request was refused
before anything was written, so replaying it with fresh credentials is safe for a write too.

The two compose without multiplying: the 401 replay re-enters the resilience policy exactly
once, so a `401` followed by persistent `500`s costs `1 + (1 + retry.count)` requests, not
`(1 + retry.count)²`.

## The client

`factory.get(key)` returns an `HttpClient` — **not** an `AxiosInstance`. Axios is an
implementation detail: auth, resilience and configuration are already this package's concerns,
so exposing a third-party client's full API as ours would tie every consumer to it and make the
transport impossible to change.

```ts
interface HttpClient {
  readonly baseURL: string | undefined;
  get<T>(url, options?): Promise<T>;
  post<T>(url, body?, options?): Promise<T>;
  put<T>(url, body?, options?): Promise<T>;
  patch<T>(url, body?, options?): Promise<T>;
  delete<T>(url, options?): Promise<T>;
  request<T>(request): Promise<T>;
  readonly raw: unknown;      // escape hatch
}
```

Methods resolve to the **response body** — no envelope unwrapping. Options are transport-neutral
(`headers`, `params`, `signal`, `responseType: 'json' | 'text' | 'binary'`, `retry` — see
[Which requests are retried](#which-requests-are-retried)).

`raw` exists for integrations that must attach interceptors and for tests that mock the
transport. Application code using it is coupled to the current transport; swapping transports
means writing a sibling of `AxiosHttpClient` and nothing else.

## Extending instances — `onInstanceCreated`

Cross-cutting concerns (logging, tracing, metrics) are **not** built in. The factory instead
calls an optional hook for each new `AxiosInstance`, **before** attaching its own auth and
resilience interceptors:

```ts
const factory = new HttpProviderFactory(config, {
  onInstanceCreated: (instance, key, role) => {
    // role: 'client' for the provider, 'auth' for the token-exchange client
    instance.interceptors.response.use(onSuccess, onFailure);
  }
});
```

Ordering is the point. Axios runs response interceptors in registration order, so anything
registered here observes a raw failure **before** the 401 auth handler can recover it. Register
afterwards instead and a `401` is invisible while its replay gets counted twice.

[`@radoslavirha/tsed-http-provider`](../tsed-http-provider) uses this seam to add redacted
request/response logging.
