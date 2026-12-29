---
type: component
component: "@radoslavirha/tsed-http-provider"
description: "Ts.ED wiring for @radoslavirha/http-provider that turns the externalApis configuration into injectable, resilient, logged HTTP clients."
tags: [http-client, tsed, observability, redaction]
---

# @radoslavirha/tsed-http-provider

Ts.ED wiring for [`@radoslavirha/http-provider`](../http-provider): one injectable
`HttpProviderService` that turns the `externalApis` block of your configuration into
auth-aware, resilient, **logged** `HttpClient` instances.

The core package is framework-free and has no logging. This package adds it, using the API's
`Logger` and [`@radoslavirha/redaction`](https://github.com/radoslavirha/toolkit-hub/tree/main/packages/redaction)
— the same split as [`health`](../health) / [`tsed-health`](../tsed-health).
`tsed-logger` covers **inbound** request logging; this covers **outbound**.

## 🚀 Quick Reference for AI Agents

```ts
import { InjectHttpClient } from '@radoslavirha/tsed-http-provider';
import type { HttpClient } from '@radoslavirha/http-provider';

@Injectable()
@Scope(ProviderScope.SINGLETON)
export class CatalogEndpoint {
  @InjectHttpClient(ExternalApi.Catalog)
  private readonly client!: HttpClient;

  // base URL, auth, resilience and logging all come from configuration;
  // failures already arrive as 502/503/504
  public async fetchItem(sku: string): Promise<CatalogItemDTO> {
    const item = await this.client.get<object>('/items', { params: { sku } });
    return Serializer.deserialize(item, CatalogItemDTO);
  }
}
```

## Setup

**1. Declare the external APIs as an enum** — values must match the configuration keys.

```ts
// src/models/config/ExternalApi.enum.ts
export enum ExternalApi {
  Catalog = 'CATALOG'
}
```

**2. Add `externalApis` to the config schema.** `createExternalApisSchema` ties it to the enum,
so missing required keys fail at config load rather than at first call. Keep it
**required** — if the service cannot work without its external APIs, an absent block should stop
startup rather than surface as a runtime error on the first request.

Runtime parsing intentionally tolerates unknown extra keys to preserve rolling-deployment
compatibility. This allows config to be prepared ahead of rollout while older pods still run.
As a deployment rule, the whole configuration must remain backward compatible with both the
currently running and next application versions.

```ts
export const ConfigSchema = BaseConfig.extend({
  // required: a missing block should fail at config load, not at first call
  externalApis: createExternalApisSchema(Object.values(ExternalApi)),
  logger: LoggerOptionsSchema.optional()
});
```

**3. Bind the token**, the same way `LoggerProvider` binds `Logger`. Only configuration is
passed — the logger is resolved from the container by the base class:

```ts
// src/providers/HttpProviderProvider.ts
@Injectable({ token: HttpProviderService, scope: ProviderScope.SINGLETON })
export class HttpProviderProvider extends HttpProviderService<ExternalApi> {
  constructor(configService: ConfigService) {
    super(configService.config.externalApis);
  }
}
```

Export it from `providers/index.ts` so Ts.ED registers it. Do **not** also add a bare
`@Injectable()` — `@Injectable({ token })` already replaces the provider.

**4. Configure**, in `config/*.json`:

```json
{
  "externalApis": {
    "CATALOG": {
      "baseURL": "https://catalog.example.com/v1",
      "resilience": {
        "timeout": { "ms": 10000 },
        "retry": { "count": 2, "backoffMs": 500 },
        "circuitBreaker": {}
      },
      "logging": {
        "enabled": true,
        "stack": false
      },
      "retriableStatusCodes": [500, 502, 503, 504, 429, 408]
    }
  }
}
```

Base URLs, auth, resilience and logging all live in configuration — services hold only relative
paths.

## Endpoint services

An endpoint service wraps one external API. There is no base class and no custom client — two
narrow mechanisms, each doing one job:

| Concern | Mechanism |
|---|---|
| Client resolution | `@InjectHttpClient(key)` — Ts.ED `@Inject` with a transform |
| Failure translation | Response interceptor, attached to every configured client |

```ts
@Injectable()
@Scope(ProviderScope.SINGLETON)
export class CatalogEndpoint {
  @InjectHttpClient(ExternalApi.Catalog)
  private readonly client!: HttpClient;

  public async fetchItem(sku: string): Promise<CatalogItemDTO> {
    const item = await this.client.get<object>('/items', { params: { sku } });
    return Serializer.deserialize(item, CatalogItemDTO);
  }
}
```

No constructor, no try/catch, and no HTTP library named in application code. The client is the
plain `HttpClient` from `@radoslavirha/http-provider` — standard `get`/`post`/`put`/`patch`/
`delete`/`request`, nothing invented on top.

**Deserialization is not this package's job.** Endpoints map bodies to DTOs with `Serializer`
from `@radoslavirha/tsed-common`, the same utility used everywhere else in the codebase. An HTTP
provider provides HTTP clients; model mapping is a separate concern and stays at the call site.

### Failure translation

An unreachable dependency is a failure of **this** service, so upstream statuses are never
passed through:

| Cause | Becomes |
|---|---|
| Circuit open (`BrokenCircuitError`) | `ServiceUnavailable` — 503 |
| Timeout (`TaskCancelledError`) | `GatewayTimeout` — 504 |
| Upstream returned an error status | `BadGateway` — 502 |
| Upstream unreachable (network error) | `BadGateway` — 502 |
| The caller's `signal` was aborted (`CanceledError` of axios) | not translated: the caller gave up, the upstream did not fail |

Messages name the API (`External API CATALOG responded with 503.`). A caller that cares about what the
upstream answered asks `UpstreamFailure`, which takes whatever the `catch` got:

```ts
try {
  return await this.endpoint.fetchItem(sku);
} catch (error) {
  if (new UpstreamFailure(error).status === 404) throw new NotFound(`Item ${sku} not found.`);
  throw error;
}
```

It has the `status` and the `body` of the answer, both `undefined` when there was none. When
`tokenRequestFailed` is `true`, they are the answer of the token endpoint and the call itself was never
sent, so check it before you read a status of an API with `token-exchange`.

The original error is kept as `origin`. Its message stays out of the new one, because an HTTP
exception's message reaches your own client, and the original can name an internal host and port. Do the
same in your own code: Ts.ED appends the message of an error passed as second argument
(`new BadGateway('…', error)`). The original message is `error_message` in the log line of the call; with
`logging.enabled: false` this package logs it nowhere.

Translation is attached **after** the auth interceptor, not through the `onInstanceCreated`
seam — that seam runs first, so a `401` would become a `BadGateway` before the auth retry ever
saw it.

Endpoints do **not** log; `HttpProviderService` already logs every outbound exchange including
failures, so logging again would duplicate lines.

## Logging

Every outbound call emits one line, scoped per API (`HTTP_CLIENT:CATALOG`), shaped like the
inbound entries from `@radoslavirha/tsed-logger`. The message names the direction and the
transport — `Upstream HTTP request completed` / `Upstream HTTP request failed` — so a Grafana
query can tell an outbound call apart from the inbound `Request completed` without leaning on
`scope`, and a future non-HTTP client gets its own message. A call whose caller gave up is no failure:
it logs `Upstream HTTP request aborted` as a warning, like the inbound `Request aborted` of a client that
disconnects.

```json
{
  "scope": "HTTP_CLIENT:CATALOG",
  "body": "Upstream HTTP request completed",
  "provider": "CATALOG",
  "method": "GET",
  "url": "https://catalog.example.com/v1/items",
  "status": 200,
  "duration": 148,
  "headers": "{\"authorization\":\"***\"}",
  "query": "{\"sku\":\"A-1\"}",
  "response": "{\"sku\":\"A-1\"}"
}
```

`url` never holds a query, because a credential can sit there. Parameters written into the path are logged
under `query` with those given as `params`, and redacted by the same `redactPaths`.

The token-exchange auth call is logged too, under `<key>:auth`.

Since `HttpInstrumentation` is enabled via `@radoslavirha/otel`, these lines carry the
`trace_id` of the outbound span — Grafana links the log row straight to the trace.

### Options (`logging`, per entry)

| Field | Default | Meaning |
|---|---|---|
| `enabled` | `true` | Disable logging for this API. |
| `headers` | off | Request headers as actually sent. |
| `query` | off | Query-string parameters. |
| `request` | off | Outgoing request payload. |
| `response` | off | Response payload; non-textual bodies log as `[[ BINARY ]]`. |
| `stack` | `false` | Include `error_stack` on failures. |

Each section takes `{ enabled, redactPaths }` — the shared vocabulary from
`@radoslavirha/redaction`, identical to `tsed-logger`'s inbound `requests` section. Redactors
are compiled **once per API**, never per request.

```json
{
  "auth-api": {
    "baseURL": "https://auth.example.com",
    "logging": {
      "request": { "enabled": true, "redactPaths": ["client_secret"] },
      "response": { "enabled": true, "redactPaths": ["access_token", "refresh_token"] }
    }
  }
}
```

Selectors: `authorization` (root), `user.password` (nested), `items.*.token` (wildcard),
`["set-cookie"]` (**required** bracket form for hyphenated names).

### What is redacted by default

Defaults are metadata-only: headers, query, request, and response sections are disabled until
explicitly enabled.

When `headers` logging is enabled without custom `redactPaths`, it defaults to
`DEFAULT_HEADER_REDACT_PATHS`, the headers that usually carry a credential. A list of your own replaces
that default. The headers and query parameters that the `auth.transport` of the entry sends are always
added to it.

Payloads, query strings and responses are **not** redacted by default — list sensitive paths
per API.

### Implementation notes

- Logging attaches through the core factory's `onInstanceCreated` seam, so it observes a raw
  `401` before the auth retry recovers it. One line per real exchange: a failure for the `401`
  and a success for the replay, rather than the `401` vanishing and the replay logged twice.
- Headers, query and payload are captured in the request interceptor, because axios runs
  `transformRequest` afterwards and `config.data` would already be a serialised string by
  response time.
- `duration` covers the whole exchange including resilience retries.

## API

| Export | Purpose |
|---|---|
| `AuthStrategy` | The values of `auth.strategy`, for code that builds an entry. |
| `InjectHttpClient(key)` | Property decorator injecting the `HttpClient` for one configured API. |
| `UpstreamFailure` | What an upstream answered when a call failed, read from any caught error. |
| `HttpProviderService<K>` | Injectable factory wrapper. `get(key)` returns the cached `HttpClient`; throws for an unconfigured key. `degraded()` returns the keys whose circuit breaker is not closed, for health checks. |
| `attachErrorTranslation` | The failure-translation interceptor, for wiring outside the service. |
| `createExternalApisSchema(keys)` | Zod schema for the `externalApis` config block: listed enum keys are required; unknown extra keys are tolerated/stripped for rollout compatibility. |
| `ExternalApiEntrySchema` | One entry: core provider fields plus `logging`. |
| `attachRequestLogging` | The interceptor itself, for wiring outside the service. |
| `HttpLogConfigSchema` | The `logging` section schema. |
