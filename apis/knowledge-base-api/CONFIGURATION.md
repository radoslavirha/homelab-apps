# knowledge-base-api — configuration

<!-- Generated from the configuration schema. Do not edit by hand. -->

The service reads one JSON document (the `config` library: `config/<NODE_ENV>.json`; in a cluster, the mounted ConfigMap). It is validated at boot, and an invalid document stops the service. Keys not listed here are ignored.

**Required** means the key must be present whenever its parent is. A key with a default may be left out.

## Sections

| Section | Required | Description |
| --- | --- | --- |
| [`server`](#server) | yes | Ts.ED server settings. Keys other than httpPort are passed to the Ts.ED server configuration unchanged. |
| [`errorDetails`](#errordetails) |  | Put the message and the stack of an error into the answer. When false, an unexpected error answers only with the name and the message of its HTTP status, and an HTTP exception answers without its stack. |
| [`serviceName`](#servicename) |  | Service name. Defaults to the name in package.json. |
| [`publicURL`](#publicurl) |  | Public URL of the service, with protocol, host and path, when it is served behind a reverse proxy. |
| [`externalApis`](#externalapis) | yes | External APIs this service calls — base URL, auth, resilience and logging per API. |
| [`database`](#database) | yes | The Postgres database this service owns: schema, index and search. |
| [`migrations`](#migrations) |  | Database migrations at server start: APPLY applies pending migrations, creates the declared model indexes and knowledge base rows; VERIFY applies nothing and refuses to start while a migration is pending or the declared state differs. The `migrate up` command always applies. |
| [`github`](#github) |  | GitHub credentials — an App or a token — for every knowledge base with source GIT that has no `git.github` of its own. |
| [`embeddings`](#embeddings) |  | Embedding models served by Ollama. |
| [`knowledgeBases`](#knowledgebases) | yes | Every knowledge base this service indexes and serves. |
| [`indexer`](#indexer) |  | The background indexing loop. |
| [`parser`](#parser) |  | The limits of the separate process that parses documents. A write that exceeds one is refused, an indexed document is skipped. |
| [`search`](#search) |  | Hybrid search tuning. |
| [`facets`](#facets) |  | The facets of the documents a knowledge base holds. |
| [`health`](#health) |  | Health endpoint configuration. |
| [`logger`](#logger) |  | Logger configuration. |
| [`otel`](#otel) |  | OpenTelemetry configuration. |
| [`auth`](#auth) | yes | Authentication configuration. |

## Minimal example

Only the required keys, with placeholder values. Everything else falls back to its default.

```json
{
  "server": {
    "httpPort": 0
  },
  "externalApis": {
    "OLLAMA": {
      "baseURL": "https://example.com"
    },
    "OLLAMA_SEARCH": {
      "baseURL": "https://example.com"
    }
  },
  "database": {
    "host": "<string>",
    "database": "<string>",
    "user": "<string>",
    "password": "<string>"
  },
  "knowledgeBases": [
    {
      "id": "<string>",
      "roles": {
        "READER": [
          "<string>"
        ],
        "EDITOR": [
          "<string>"
        ],
        "ADMIN": [
          "<string>"
        ]
      },
      "source": "GIT",
      "git": {}
    }
  ],
  "auth": {
    "IDP": {
      "type": "bearer-jwt",
      "trustedIssuers": [
        {
          "name": "<string>",
          "issuer": "<string>",
          "audience": "<string>",
          "key": {
            "source": "value",
            "value": "<string>"
          }
        }
      ]
    }
  }
}
```

## server

Ts.ED server settings. Keys other than httpPort are passed to the Ts.ED server configuration unchanged.

Required.

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `server.httpPort` | number | yes |  | HTTP port the server listens on. A numeric string (from an environment variable) is accepted. |

## errorDetails

Put the message and the stack of an error into the answer. When false, an unexpected error answers only with the name and the message of its HTTP status, and an HTTP exception answers without its stack.

Optional. Default `false`.

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `errorDetails` | boolean |  | `false` | Put the message and the stack of an error into the answer. When false, an unexpected error answers only with the name and the message of its HTTP status, and an HTTP exception answers without its stack. |

## serviceName

Service name. Defaults to the name in package.json.

Optional.

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `serviceName` | string |  |  | Service name. Defaults to the name in package.json. |

## publicURL

Public URL of the service, with protocol, host and path, when it is served behind a reverse proxy.

Optional.

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `publicURL` | string |  |  | Public URL of the service, with protocol, host and path, when it is served behind a reverse proxy. |

## externalApis

External APIs this service calls — base URL, auth, resilience and logging per API.

Required.

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA` | object | yes |  | One external API: base URL, auth, resilience and outbound logging. |
| `externalApis.OLLAMA_SEARCH` | object | yes |  | One external API: base URL, auth, resilience and outbound logging. |

<details>
<summary><code>externalApis.OLLAMA</code> — One external API: base URL, auth, resilience and outbound logging.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA` | object | yes |  | One external API: base URL, auth, resilience and outbound logging. |
| `externalApis.OLLAMA.baseURL` | string (uri) | yes |  | Base URL every request path is resolved against. |
| `externalApis.OLLAMA.auth` | one of (see below) |  |  | How requests to this API are authenticated. Pick the variant with `strategy`; without `strategy` no credential is produced. |
| `externalApis.OLLAMA.resilience` | object |  |  | Timeout, retry and circuit breaker for requests to this API. Omit to send requests without them. |
| `externalApis.OLLAMA.retriableStatusCodes` | array of integer |  | `[500,502,503,504]` | HTTP statuses counted as transient failures, for retry and for the circuit breaker. |
| `externalApis.OLLAMA.logging` | object |  | `{"enabled":true,"headers":{"enabled":false,"redactPaths":[]},"query":{"enabled":false,"redactPaths":[]},"request":{"enabled":false,"redactPaths":[]},"response":{"enabled":false,"redactPaths":[]},"stack":false}` | Outbound request logging. Metadata only by default; each payload section is opt-in and redacted before it reaches the logger. |

<details>
<summary><code>externalApis.OLLAMA.auth</code>: one of 5</summary>
<blockquote>

Pick the variant with `strategy`.

<details>
<summary><code>externalApis.OLLAMA.auth</code> — <code>strategy: "kubernetes-service-account"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.strategy` | `"kubernetes-service-account"` | yes |  | Send the pod's Kubernetes service account token. The file is read on every request, so kubelet rotation is picked up. |
| `externalApis.OLLAMA.auth.tokenPath` | string |  | `"/var/run/secrets/kubernetes.io/serviceaccount/token"` | Path of the projected service account token file. |
| `externalApis.OLLAMA.auth.transport` | object |  | `{"headers":[{"name":"Authorization","credential":"value","prefix":"Bearer "}]}` | Where the token goes. The credential is named `value`. Default: `Authorization: Bearer <token>`. |

<details>
<summary><code>externalApis.OLLAMA.auth.transport</code> — Where the token goes. The credential is named <code>value</code>. Default: <code>Authorization: Bearer &lt;token&gt;</code>.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.transport` | object |  | `{"headers":[{"name":"Authorization","credential":"value","prefix":"Bearer "}]}` | Where the token goes. The credential is named `value`. Default: `Authorization: Bearer <token>`. |
| `externalApis.OLLAMA.auth.transport.headers` | array of one of (see below) |  |  | Headers to send. Each entry carries either a fixed `value` or a `credential`. |
| `externalApis.OLLAMA.auth.transport.queryParams` | array of one of (see below) |  |  | Query parameters to send. Each entry carries either a fixed `value` or a `credential`. |

<details>
<summary><code>externalApis.OLLAMA.auth.transport.headers[]</code>: one of 2</summary>
<blockquote>

Give exactly one of the shapes below.

<details>
<summary><code>externalApis.OLLAMA.auth.transport.headers[]</code> — with <code>credential</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.transport.headers[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA.auth.transport.headers[].credential` | string (non-empty) | yes |  | Name of a credential the auth strategy produces: `value`, or for `token-exchange` an `as` name from `tokenExtractor`. |
| `externalApis.OLLAMA.auth.transport.headers[].prefix` | string |  |  | Text put before the credential, e.g. `Bearer `. |
| `externalApis.OLLAMA.auth.transport.headers[].suffix` | string |  |  | Text put after the credential. |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.auth.transport.headers[]</code> — with <code>value</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.transport.headers[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA.auth.transport.headers[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.auth.transport.queryParams[]</code>: one of 2</summary>
<blockquote>

Give exactly one of the shapes below.

<details>
<summary><code>externalApis.OLLAMA.auth.transport.queryParams[]</code> — with <code>credential</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.transport.queryParams[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA.auth.transport.queryParams[].credential` | string (non-empty) | yes |  | Name of a credential the auth strategy produces: `value`, or for `token-exchange` an `as` name from `tokenExtractor`. |
| `externalApis.OLLAMA.auth.transport.queryParams[].prefix` | string |  |  | Text put before the credential, e.g. `Bearer `. |
| `externalApis.OLLAMA.auth.transport.queryParams[].suffix` | string |  |  | Text put after the credential. |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.auth.transport.queryParams[]</code> — with <code>value</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.transport.queryParams[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA.auth.transport.queryParams[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.auth</code> — <code>strategy: "token-exchange"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.strategy` | `"token-exchange"` | yes |  | Fetch a token from a token endpoint and cache it; a 401 from the upstream drops the cache and the next request fetches a new one. |
| `externalApis.OLLAMA.auth.request` | object | yes |  | The token request. |
| `externalApis.OLLAMA.auth.tokenExtractor` | one of (see below) | yes |  | Which fields of the token response become credentials. A string is shorthand for one field stored as `value`; a list names each field and the credential name it is stored as. |
| `externalApis.OLLAMA.auth.expiresIn` | string |  |  | Dot-notation path of the token lifetime in seconds in the token response (e.g. `expires_in`). Unset: the token is cached until the upstream answers 401. |
| `externalApis.OLLAMA.auth.expiryMargin` | number (≥ 0) |  |  | Seconds before expiry at which a new token is fetched. Default 30. Used only with `expiresIn`. |
| `externalApis.OLLAMA.auth.transport` | object | yes |  | Where the extracted credentials go. |

<details>
<summary><code>externalApis.OLLAMA.auth.tokenExtractor</code>: one of 2</summary>
<blockquote>

Give exactly one of the shapes below.

<details>
<summary><code>externalApis.OLLAMA.auth.tokenExtractor</code> — variant 1</summary>
<blockquote>

Type: string

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.auth.tokenExtractor</code> — variant 2</summary>
<blockquote>

Type: array of object

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.tokenExtractor[].field` | string | yes |  | Dot-notation path of a string in the token response (e.g. `access_token`, `data.token`). |
| `externalApis.OLLAMA.auth.tokenExtractor[].as` | string | yes |  | Credential name a transport entry refers to in its `credential`. |

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.auth.request</code> — The token request.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.request` | object | yes |  | The token request. |
| `externalApis.OLLAMA.auth.request.method` | `"GET"` \| `"POST"` \| `"PUT"` \| `"PATCH"` |  | `"POST"` | HTTP method of the token request. |
| `externalApis.OLLAMA.auth.request.url` | string (uri) | yes |  | URL of the token endpoint. |
| `externalApis.OLLAMA.auth.request.headers` | array of object |  |  | Fixed headers sent with the token request. |
| `externalApis.OLLAMA.auth.request.queryParams` | array of object |  |  | Fixed query parameters sent with the token request. |
| `externalApis.OLLAMA.auth.request.body` | object |  |  | Request body of the token request, sent as given. |

<details>
<summary><code>externalApis.OLLAMA.auth.request.headers[]</code> — Fixed headers sent with the token request.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.request.headers` | array of object |  |  | Fixed headers sent with the token request. |
| `externalApis.OLLAMA.auth.request.headers[].name` | string | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA.auth.request.headers[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.auth.request.queryParams[]</code> — Fixed query parameters sent with the token request.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.request.queryParams` | array of object |  |  | Fixed query parameters sent with the token request. |
| `externalApis.OLLAMA.auth.request.queryParams[].name` | string | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA.auth.request.queryParams[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.auth.transport</code> — Where the extracted credentials go.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.transport` | object | yes |  | Where the extracted credentials go. |
| `externalApis.OLLAMA.auth.transport.headers` | array of one of (see below) |  |  | Headers to send. Each entry carries either a fixed `value` or a `credential`. |
| `externalApis.OLLAMA.auth.transport.queryParams` | array of one of (see below) |  |  | Query parameters to send. Each entry carries either a fixed `value` or a `credential`. |

<details>
<summary><code>externalApis.OLLAMA.auth.transport.headers[]</code>: one of 2</summary>
<blockquote>

Give exactly one of the shapes below.

<details>
<summary><code>externalApis.OLLAMA.auth.transport.headers[]</code> — with <code>credential</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.transport.headers[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA.auth.transport.headers[].credential` | string (non-empty) | yes |  | Name of a credential the auth strategy produces: `value`, or for `token-exchange` an `as` name from `tokenExtractor`. |
| `externalApis.OLLAMA.auth.transport.headers[].prefix` | string |  |  | Text put before the credential, e.g. `Bearer `. |
| `externalApis.OLLAMA.auth.transport.headers[].suffix` | string |  |  | Text put after the credential. |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.auth.transport.headers[]</code> — with <code>value</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.transport.headers[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA.auth.transport.headers[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.auth.transport.queryParams[]</code>: one of 2</summary>
<blockquote>

Give exactly one of the shapes below.

<details>
<summary><code>externalApis.OLLAMA.auth.transport.queryParams[]</code> — with <code>credential</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.transport.queryParams[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA.auth.transport.queryParams[].credential` | string (non-empty) | yes |  | Name of a credential the auth strategy produces: `value`, or for `token-exchange` an `as` name from `tokenExtractor`. |
| `externalApis.OLLAMA.auth.transport.queryParams[].prefix` | string |  |  | Text put before the credential, e.g. `Bearer `. |
| `externalApis.OLLAMA.auth.transport.queryParams[].suffix` | string |  |  | Text put after the credential. |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.auth.transport.queryParams[]</code> — with <code>value</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.transport.queryParams[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA.auth.transport.queryParams[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.auth</code> — <code>strategy: "jwt-self-signed"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.strategy` | `"jwt-self-signed"` | yes |  | Sign a JWT locally and send it. The token is reused until shortly before it expires. |
| `externalApis.OLLAMA.auth.key` | one of (see below) | yes |  | Signing key. |
| `externalApis.OLLAMA.auth.algorithm` | `"RS256"` \| `"ES256"` \| `"HS256"` |  | `"RS256"` | Signing algorithm. |
| `externalApis.OLLAMA.auth.claims` | object |  |  | Claims of the signed token. |
| `externalApis.OLLAMA.auth.transport` | object |  | `{"headers":[{"name":"Authorization","credential":"value","prefix":"Bearer "}]}` | Where the token goes. The credential is named `value`. Default: `Authorization: Bearer <token>`. |

<details>
<summary><code>externalApis.OLLAMA.auth.key</code>: one of 2</summary>
<blockquote>

Pick the variant with `source`.

<details>
<summary><code>externalApis.OLLAMA.auth.key</code> — <code>source: "file"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.key.source` | `"file"` | yes |  | Key read from a file when a token is signed. |
| `externalApis.OLLAMA.auth.key.path` | string | yes |  | Path of the key file. |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.auth.key</code> — <code>source: "value"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.key.source` | `"value"` | yes |  | Key carried in the configuration itself. |
| `externalApis.OLLAMA.auth.key.value` | string | yes |  | The key: an HMAC secret for HS256, otherwise a PEM-encoded PKCS#8 private key. |

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.auth.claims</code> — Claims of the signed token.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.claims` | object |  |  | Claims of the signed token. |
| `externalApis.OLLAMA.auth.claims.iss` | string |  |  | `iss` claim. Omitted from the token when unset. |
| `externalApis.OLLAMA.auth.claims.sub` | string |  |  | `sub` claim. Omitted from the token when unset. |
| `externalApis.OLLAMA.auth.claims.aud` | string \| array of string |  |  | `aud` claim, one audience or a list. Omitted from the token when unset. |
| `externalApis.OLLAMA.auth.claims.exp` | integer (> 0) |  | `3600` | Token lifetime in seconds. `iat` is always set. |
| `externalApis.OLLAMA.auth.claims.additionalClaims` | object |  |  | Further claims added to the payload as given. |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.auth.transport</code> — Where the token goes. The credential is named <code>value</code>. Default: <code>Authorization: Bearer &lt;token&gt;</code>.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.transport` | object |  | `{"headers":[{"name":"Authorization","credential":"value","prefix":"Bearer "}]}` | Where the token goes. The credential is named `value`. Default: `Authorization: Bearer <token>`. |
| `externalApis.OLLAMA.auth.transport.headers` | array of one of (see below) |  |  | Headers to send. Each entry carries either a fixed `value` or a `credential`. |
| `externalApis.OLLAMA.auth.transport.queryParams` | array of one of (see below) |  |  | Query parameters to send. Each entry carries either a fixed `value` or a `credential`. |

<details>
<summary><code>externalApis.OLLAMA.auth.transport.headers[]</code>: one of 2</summary>
<blockquote>

Give exactly one of the shapes below.

<details>
<summary><code>externalApis.OLLAMA.auth.transport.headers[]</code> — with <code>credential</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.transport.headers[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA.auth.transport.headers[].credential` | string (non-empty) | yes |  | Name of a credential the auth strategy produces: `value`, or for `token-exchange` an `as` name from `tokenExtractor`. |
| `externalApis.OLLAMA.auth.transport.headers[].prefix` | string |  |  | Text put before the credential, e.g. `Bearer `. |
| `externalApis.OLLAMA.auth.transport.headers[].suffix` | string |  |  | Text put after the credential. |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.auth.transport.headers[]</code> — with <code>value</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.transport.headers[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA.auth.transport.headers[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.auth.transport.queryParams[]</code>: one of 2</summary>
<blockquote>

Give exactly one of the shapes below.

<details>
<summary><code>externalApis.OLLAMA.auth.transport.queryParams[]</code> — with <code>credential</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.transport.queryParams[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA.auth.transport.queryParams[].credential` | string (non-empty) | yes |  | Name of a credential the auth strategy produces: `value`, or for `token-exchange` an `as` name from `tokenExtractor`. |
| `externalApis.OLLAMA.auth.transport.queryParams[].prefix` | string |  |  | Text put before the credential, e.g. `Bearer `. |
| `externalApis.OLLAMA.auth.transport.queryParams[].suffix` | string |  |  | Text put after the credential. |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.auth.transport.queryParams[]</code> — with <code>value</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.transport.queryParams[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA.auth.transport.queryParams[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.auth</code> — <code>strategy: "api-key"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.strategy` | `"api-key"` | yes |  | Send a static key. A workaround for an upstream with no IdP to issue tokens. |
| `externalApis.OLLAMA.auth.key` | one of (see below) | yes |  | The static key. |
| `externalApis.OLLAMA.auth.transport` | object |  | `{"headers":[{"name":"Authorization","credential":"value","prefix":"Bearer "}]}` | Where the key goes. The credential is named `value`. Default: `Authorization: Bearer <key>`. |

<details>
<summary><code>externalApis.OLLAMA.auth.key</code>: one of 2</summary>
<blockquote>

Pick the variant with `source`.

<details>
<summary><code>externalApis.OLLAMA.auth.key</code> — <code>source: "file"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.key.source` | `"file"` | yes |  | Key read from a file, e.g. a Docker secret. Read on every request, so a changed file is picked up. |
| `externalApis.OLLAMA.auth.key.path` | string (non-empty) | yes |  | Path of the key file. |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.auth.key</code> — <code>source: "value"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.key.source` | `"value"` | yes |  | Key carried in the configuration itself, e.g. set from an environment variable. |
| `externalApis.OLLAMA.auth.key.value` | string (non-empty) | yes |  | The key. |

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.auth.transport</code> — Where the key goes. The credential is named <code>value</code>. Default: <code>Authorization: Bearer &lt;key&gt;</code>.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.transport` | object |  | `{"headers":[{"name":"Authorization","credential":"value","prefix":"Bearer "}]}` | Where the key goes. The credential is named `value`. Default: `Authorization: Bearer <key>`. |
| `externalApis.OLLAMA.auth.transport.headers` | array of one of (see below) |  |  | Headers to send. Each entry carries either a fixed `value` or a `credential`. |
| `externalApis.OLLAMA.auth.transport.queryParams` | array of one of (see below) |  |  | Query parameters to send. Each entry carries either a fixed `value` or a `credential`. |

<details>
<summary><code>externalApis.OLLAMA.auth.transport.headers[]</code>: one of 2</summary>
<blockquote>

Give exactly one of the shapes below.

<details>
<summary><code>externalApis.OLLAMA.auth.transport.headers[]</code> — with <code>credential</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.transport.headers[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA.auth.transport.headers[].credential` | string (non-empty) | yes |  | Name of a credential the auth strategy produces: `value`, or for `token-exchange` an `as` name from `tokenExtractor`. |
| `externalApis.OLLAMA.auth.transport.headers[].prefix` | string |  |  | Text put before the credential, e.g. `Bearer `. |
| `externalApis.OLLAMA.auth.transport.headers[].suffix` | string |  |  | Text put after the credential. |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.auth.transport.headers[]</code> — with <code>value</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.transport.headers[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA.auth.transport.headers[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.auth.transport.queryParams[]</code>: one of 2</summary>
<blockquote>

Give exactly one of the shapes below.

<details>
<summary><code>externalApis.OLLAMA.auth.transport.queryParams[]</code> — with <code>credential</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.transport.queryParams[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA.auth.transport.queryParams[].credential` | string (non-empty) | yes |  | Name of a credential the auth strategy produces: `value`, or for `token-exchange` an `as` name from `tokenExtractor`. |
| `externalApis.OLLAMA.auth.transport.queryParams[].prefix` | string |  |  | Text put before the credential, e.g. `Bearer `. |
| `externalApis.OLLAMA.auth.transport.queryParams[].suffix` | string |  |  | Text put after the credential. |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.auth.transport.queryParams[]</code> — with <code>value</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.transport.queryParams[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA.auth.transport.queryParams[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.auth</code> — <code>strategy: "none"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.strategy` | `"none"` |  |  | No credential is produced. Fixed headers or query parameters may still be sent through `transport`. |
| `externalApis.OLLAMA.auth.transport` | object |  |  | Fixed headers and query parameters, e.g. an API key. |

<details>
<summary><code>externalApis.OLLAMA.auth.transport</code> — Fixed headers and query parameters, e.g. an API key.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.transport` | object |  |  | Fixed headers and query parameters, e.g. an API key. |
| `externalApis.OLLAMA.auth.transport.headers` | array of object |  |  | Fixed headers to send. |
| `externalApis.OLLAMA.auth.transport.queryParams` | array of object |  |  | Fixed query parameters to send. |

<details>
<summary><code>externalApis.OLLAMA.auth.transport.headers[]</code> — Fixed headers to send.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.transport.headers` | array of object |  |  | Fixed headers to send. |
| `externalApis.OLLAMA.auth.transport.headers[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA.auth.transport.headers[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.auth.transport.queryParams[]</code> — Fixed query parameters to send.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.auth.transport.queryParams` | array of object |  |  | Fixed query parameters to send. |
| `externalApis.OLLAMA.auth.transport.queryParams[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA.auth.transport.queryParams[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.resilience</code> — Timeout, retry and circuit breaker for requests to this API. Omit to send requests without them.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.resilience` | object |  |  | Timeout, retry and circuit breaker for requests to this API. Omit to send requests without them. |
| `externalApis.OLLAMA.resilience.timeout` | object |  |  | Per-attempt timeout. Omit to disable. |
| `externalApis.OLLAMA.resilience.retry` | object |  |  | Retry policy. Omit to disable. Retries wrap the circuit breaker and the timeout, so each attempt gets its own timeout. |
| `externalApis.OLLAMA.resilience.circuitBreaker` | object |  |  | Sampling circuit breaker. Omit to disable; `{}` enables it with the defaults. |

<details>
<summary><code>externalApis.OLLAMA.resilience.timeout</code> — Per-attempt timeout. Omit to disable.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.resilience.timeout` | object |  |  | Per-attempt timeout. Omit to disable. |
| `externalApis.OLLAMA.resilience.timeout.ms` | integer (≥ 1, ≤ 2147483647) |  | `5000` | Time limit for one attempt, in ms. When it runs out the attempt is aborted through its AbortSignal and rejects. |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.resilience.retry</code> — Retry policy. Omit to disable. Retries wrap the circuit breaker and the timeout, so each attempt gets its own timeout.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.resilience.retry` | object |  |  | Retry policy. Omit to disable. Retries wrap the circuit breaker and the timeout, so each attempt gets its own timeout. |
| `externalApis.OLLAMA.resilience.retry.count` | integer (≥ 0) |  | `0` | Additional attempts after the first one. `0` disables retry. |
| `externalApis.OLLAMA.resilience.retry.backoffMs` | integer (≥ 0, ≤ 2147483647) |  | `250` | Constant delay between attempts, in ms. |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.resilience.circuitBreaker</code> — Sampling circuit breaker. Omit to disable; <code>{}</code> enables it with the defaults.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.resilience.circuitBreaker` | object |  |  | Sampling circuit breaker. Omit to disable; `{}` enables it with the defaults. |
| `externalApis.OLLAMA.resilience.circuitBreaker.halfOpenAfterMs` | integer (≥ 0) |  | `10000` | How long the circuit stays open, in ms, before one trial call is let through (half-open). |
| `externalApis.OLLAMA.resilience.circuitBreaker.threshold` | number (> 0, < 1) |  | `0.5` | Error ratio over the sampling window above which the circuit opens. |
| `externalApis.OLLAMA.resilience.circuitBreaker.samplingDurationMs` | integer (≥ 1) |  | `10000` | Length of the trailing window the error ratio is measured over, in ms. |
| `externalApis.OLLAMA.resilience.circuitBreaker.minimumThroughput` | integer (≥ 1) |  | `5` | Calls per second the window must average before the circuit may open at all. Ignored when `minimumCalls` is set. |
| `externalApis.OLLAMA.resilience.circuitBreaker.minimumCalls` | integer (≥ 1) |  |  | Calls the window must hold before the circuit may open at all; replaces `minimumThroughput`. For a dependency called less than once per second. An old call leaves the window only as newer calls push it out, so with rare calls the window reaches back further than `samplingDurationMs`. |

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.logging</code> — Outbound request logging. Metadata only by default; each payload section is opt-in and redacted before it reaches the logger.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.logging` | object |  | `{"enabled":true,"headers":{"enabled":false,"redactPaths":[]},"query":{"enabled":false,"redactPaths":[]},"request":{"enabled":false,"redactPaths":[]},"response":{"enabled":false,"redactPaths":[]},"stack":false}` | Outbound request logging. Metadata only by default; each payload section is opt-in and redacted before it reaches the logger. |
| `externalApis.OLLAMA.logging.headers` | object |  |  | Request headers. The names of the transport headers the auth config sends are always added to `redactPaths`. |
| `externalApis.OLLAMA.logging.query` | object |  |  | Query parameters, also those written into the path. The names of the transport query parameters the auth config sends are always added to `redactPaths`. |
| `externalApis.OLLAMA.logging.request` | object |  |  | Request body. |
| `externalApis.OLLAMA.logging.response` | object |  |  | Response body. |
| `externalApis.OLLAMA.logging.enabled` | boolean |  | `true` | Log outbound requests. `false` turns the logging off entirely. |
| `externalApis.OLLAMA.logging.stack` | boolean |  | `false` | Include the error stack when a request fails. |

<details>
<summary><code>externalApis.OLLAMA.logging.headers</code> — Request headers. The names of the transport headers the auth config sends are always added to <code>redactPaths</code>.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.logging.headers` | object |  |  | Request headers. The names of the transport headers the auth config sends are always added to `redactPaths`. |
| `externalApis.OLLAMA.logging.headers.enabled` | boolean |  | `false` | Log this section. Off unless switched on. |
| `externalApis.OLLAMA.logging.headers.redactPaths` | array of string (non-empty) |  | `["authorization","Authorization","cookie","Cookie","[\"set-cookie\"]","[\"proxy-authorization\"]","[\"x-api-key\"]"]` | Selectors of the values to censor before logging: `token` (root key), `user.password` (nested path), `items.*.token` (wildcard), `["x-api-key"]` (bracket form, required for a name with a hyphen). |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.logging.query</code> — Query parameters, also those written into the path. The names of the transport query parameters the auth config sends are always added to <code>redactPaths</code>.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.logging.query` | object |  |  | Query parameters, also those written into the path. The names of the transport query parameters the auth config sends are always added to `redactPaths`. |
| `externalApis.OLLAMA.logging.query.enabled` | boolean |  | `false` | Log this section. Off unless switched on. |
| `externalApis.OLLAMA.logging.query.redactPaths` | array of string (non-empty) |  | `[]` | Selectors of the values to censor before logging: `token` (root key), `user.password` (nested path), `items.*.token` (wildcard), `["x-api-key"]` (bracket form, required for a name with a hyphen). |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.logging.request</code> — Request body.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.logging.request` | object |  |  | Request body. |
| `externalApis.OLLAMA.logging.request.enabled` | boolean |  | `false` | Log this section. Off unless switched on. |
| `externalApis.OLLAMA.logging.request.redactPaths` | array of string (non-empty) |  | `[]` | Selectors of the values to censor before logging: `token` (root key), `user.password` (nested path), `items.*.token` (wildcard), `["x-api-key"]` (bracket form, required for a name with a hyphen). |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA.logging.response</code> — Response body.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA.logging.response` | object |  |  | Response body. |
| `externalApis.OLLAMA.logging.response.enabled` | boolean |  | `false` | Log this section. Off unless switched on. |
| `externalApis.OLLAMA.logging.response.redactPaths` | array of string (non-empty) |  | `[]` | Selectors of the values to censor before logging: `token` (root key), `user.password` (nested path), `items.*.token` (wildcard), `["x-api-key"]` (bracket form, required for a name with a hyphen). |

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH</code> — One external API: base URL, auth, resilience and outbound logging.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH` | object | yes |  | One external API: base URL, auth, resilience and outbound logging. |
| `externalApis.OLLAMA_SEARCH.baseURL` | string (uri) | yes |  | Base URL every request path is resolved against. |
| `externalApis.OLLAMA_SEARCH.auth` | one of (see below) |  |  | How requests to this API are authenticated. Pick the variant with `strategy`; without `strategy` no credential is produced. |
| `externalApis.OLLAMA_SEARCH.resilience` | object |  |  | Timeout, retry and circuit breaker for requests to this API. Omit to send requests without them. |
| `externalApis.OLLAMA_SEARCH.retriableStatusCodes` | array of integer |  | `[500,502,503,504]` | HTTP statuses counted as transient failures, for retry and for the circuit breaker. |
| `externalApis.OLLAMA_SEARCH.logging` | object |  | `{"enabled":true,"headers":{"enabled":false,"redactPaths":[]},"query":{"enabled":false,"redactPaths":[]},"request":{"enabled":false,"redactPaths":[]},"response":{"enabled":false,"redactPaths":[]},"stack":false}` | Outbound request logging. Metadata only by default; each payload section is opt-in and redacted before it reaches the logger. |

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth</code>: one of 5</summary>
<blockquote>

Pick the variant with `strategy`.

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth</code> — <code>strategy: "kubernetes-service-account"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.strategy` | `"kubernetes-service-account"` | yes |  | Send the pod's Kubernetes service account token. The file is read on every request, so kubelet rotation is picked up. |
| `externalApis.OLLAMA_SEARCH.auth.tokenPath` | string |  | `"/var/run/secrets/kubernetes.io/serviceaccount/token"` | Path of the projected service account token file. |
| `externalApis.OLLAMA_SEARCH.auth.transport` | object |  | `{"headers":[{"name":"Authorization","credential":"value","prefix":"Bearer "}]}` | Where the token goes. The credential is named `value`. Default: `Authorization: Bearer <token>`. |

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.transport</code> — Where the token goes. The credential is named <code>value</code>. Default: <code>Authorization: Bearer &lt;token&gt;</code>.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.transport` | object |  | `{"headers":[{"name":"Authorization","credential":"value","prefix":"Bearer "}]}` | Where the token goes. The credential is named `value`. Default: `Authorization: Bearer <token>`. |
| `externalApis.OLLAMA_SEARCH.auth.transport.headers` | array of one of (see below) |  |  | Headers to send. Each entry carries either a fixed `value` or a `credential`. |
| `externalApis.OLLAMA_SEARCH.auth.transport.queryParams` | array of one of (see below) |  |  | Query parameters to send. Each entry carries either a fixed `value` or a `credential`. |

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.transport.headers[]</code>: one of 2</summary>
<blockquote>

Give exactly one of the shapes below.

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.transport.headers[]</code> — with <code>credential</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.transport.headers[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA_SEARCH.auth.transport.headers[].credential` | string (non-empty) | yes |  | Name of a credential the auth strategy produces: `value`, or for `token-exchange` an `as` name from `tokenExtractor`. |
| `externalApis.OLLAMA_SEARCH.auth.transport.headers[].prefix` | string |  |  | Text put before the credential, e.g. `Bearer `. |
| `externalApis.OLLAMA_SEARCH.auth.transport.headers[].suffix` | string |  |  | Text put after the credential. |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.transport.headers[]</code> — with <code>value</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.transport.headers[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA_SEARCH.auth.transport.headers[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.transport.queryParams[]</code>: one of 2</summary>
<blockquote>

Give exactly one of the shapes below.

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.transport.queryParams[]</code> — with <code>credential</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.transport.queryParams[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA_SEARCH.auth.transport.queryParams[].credential` | string (non-empty) | yes |  | Name of a credential the auth strategy produces: `value`, or for `token-exchange` an `as` name from `tokenExtractor`. |
| `externalApis.OLLAMA_SEARCH.auth.transport.queryParams[].prefix` | string |  |  | Text put before the credential, e.g. `Bearer `. |
| `externalApis.OLLAMA_SEARCH.auth.transport.queryParams[].suffix` | string |  |  | Text put after the credential. |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.transport.queryParams[]</code> — with <code>value</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.transport.queryParams[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA_SEARCH.auth.transport.queryParams[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth</code> — <code>strategy: "token-exchange"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.strategy` | `"token-exchange"` | yes |  | Fetch a token from a token endpoint and cache it; a 401 from the upstream drops the cache and the next request fetches a new one. |
| `externalApis.OLLAMA_SEARCH.auth.request` | object | yes |  | The token request. |
| `externalApis.OLLAMA_SEARCH.auth.tokenExtractor` | one of (see below) | yes |  | Which fields of the token response become credentials. A string is shorthand for one field stored as `value`; a list names each field and the credential name it is stored as. |
| `externalApis.OLLAMA_SEARCH.auth.expiresIn` | string |  |  | Dot-notation path of the token lifetime in seconds in the token response (e.g. `expires_in`). Unset: the token is cached until the upstream answers 401. |
| `externalApis.OLLAMA_SEARCH.auth.expiryMargin` | number (≥ 0) |  |  | Seconds before expiry at which a new token is fetched. Default 30. Used only with `expiresIn`. |
| `externalApis.OLLAMA_SEARCH.auth.transport` | object | yes |  | Where the extracted credentials go. |

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.tokenExtractor</code>: one of 2</summary>
<blockquote>

Give exactly one of the shapes below.

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.tokenExtractor</code> — variant 1</summary>
<blockquote>

Type: string

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.tokenExtractor</code> — variant 2</summary>
<blockquote>

Type: array of object

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.tokenExtractor[].field` | string | yes |  | Dot-notation path of a string in the token response (e.g. `access_token`, `data.token`). |
| `externalApis.OLLAMA_SEARCH.auth.tokenExtractor[].as` | string | yes |  | Credential name a transport entry refers to in its `credential`. |

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.request</code> — The token request.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.request` | object | yes |  | The token request. |
| `externalApis.OLLAMA_SEARCH.auth.request.method` | `"GET"` \| `"POST"` \| `"PUT"` \| `"PATCH"` |  | `"POST"` | HTTP method of the token request. |
| `externalApis.OLLAMA_SEARCH.auth.request.url` | string (uri) | yes |  | URL of the token endpoint. |
| `externalApis.OLLAMA_SEARCH.auth.request.headers` | array of object |  |  | Fixed headers sent with the token request. |
| `externalApis.OLLAMA_SEARCH.auth.request.queryParams` | array of object |  |  | Fixed query parameters sent with the token request. |
| `externalApis.OLLAMA_SEARCH.auth.request.body` | object |  |  | Request body of the token request, sent as given. |

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.request.headers[]</code> — Fixed headers sent with the token request.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.request.headers` | array of object |  |  | Fixed headers sent with the token request. |
| `externalApis.OLLAMA_SEARCH.auth.request.headers[].name` | string | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA_SEARCH.auth.request.headers[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.request.queryParams[]</code> — Fixed query parameters sent with the token request.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.request.queryParams` | array of object |  |  | Fixed query parameters sent with the token request. |
| `externalApis.OLLAMA_SEARCH.auth.request.queryParams[].name` | string | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA_SEARCH.auth.request.queryParams[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.transport</code> — Where the extracted credentials go.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.transport` | object | yes |  | Where the extracted credentials go. |
| `externalApis.OLLAMA_SEARCH.auth.transport.headers` | array of one of (see below) |  |  | Headers to send. Each entry carries either a fixed `value` or a `credential`. |
| `externalApis.OLLAMA_SEARCH.auth.transport.queryParams` | array of one of (see below) |  |  | Query parameters to send. Each entry carries either a fixed `value` or a `credential`. |

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.transport.headers[]</code>: one of 2</summary>
<blockquote>

Give exactly one of the shapes below.

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.transport.headers[]</code> — with <code>credential</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.transport.headers[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA_SEARCH.auth.transport.headers[].credential` | string (non-empty) | yes |  | Name of a credential the auth strategy produces: `value`, or for `token-exchange` an `as` name from `tokenExtractor`. |
| `externalApis.OLLAMA_SEARCH.auth.transport.headers[].prefix` | string |  |  | Text put before the credential, e.g. `Bearer `. |
| `externalApis.OLLAMA_SEARCH.auth.transport.headers[].suffix` | string |  |  | Text put after the credential. |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.transport.headers[]</code> — with <code>value</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.transport.headers[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA_SEARCH.auth.transport.headers[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.transport.queryParams[]</code>: one of 2</summary>
<blockquote>

Give exactly one of the shapes below.

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.transport.queryParams[]</code> — with <code>credential</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.transport.queryParams[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA_SEARCH.auth.transport.queryParams[].credential` | string (non-empty) | yes |  | Name of a credential the auth strategy produces: `value`, or for `token-exchange` an `as` name from `tokenExtractor`. |
| `externalApis.OLLAMA_SEARCH.auth.transport.queryParams[].prefix` | string |  |  | Text put before the credential, e.g. `Bearer `. |
| `externalApis.OLLAMA_SEARCH.auth.transport.queryParams[].suffix` | string |  |  | Text put after the credential. |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.transport.queryParams[]</code> — with <code>value</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.transport.queryParams[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA_SEARCH.auth.transport.queryParams[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth</code> — <code>strategy: "jwt-self-signed"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.strategy` | `"jwt-self-signed"` | yes |  | Sign a JWT locally and send it. The token is reused until shortly before it expires. |
| `externalApis.OLLAMA_SEARCH.auth.key` | one of (see below) | yes |  | Signing key. |
| `externalApis.OLLAMA_SEARCH.auth.algorithm` | `"RS256"` \| `"ES256"` \| `"HS256"` |  | `"RS256"` | Signing algorithm. |
| `externalApis.OLLAMA_SEARCH.auth.claims` | object |  |  | Claims of the signed token. |
| `externalApis.OLLAMA_SEARCH.auth.transport` | object |  | `{"headers":[{"name":"Authorization","credential":"value","prefix":"Bearer "}]}` | Where the token goes. The credential is named `value`. Default: `Authorization: Bearer <token>`. |

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.key</code>: one of 2</summary>
<blockquote>

Pick the variant with `source`.

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.key</code> — <code>source: "file"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.key.source` | `"file"` | yes |  | Key read from a file when a token is signed. |
| `externalApis.OLLAMA_SEARCH.auth.key.path` | string | yes |  | Path of the key file. |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.key</code> — <code>source: "value"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.key.source` | `"value"` | yes |  | Key carried in the configuration itself. |
| `externalApis.OLLAMA_SEARCH.auth.key.value` | string | yes |  | The key: an HMAC secret for HS256, otherwise a PEM-encoded PKCS#8 private key. |

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.claims</code> — Claims of the signed token.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.claims` | object |  |  | Claims of the signed token. |
| `externalApis.OLLAMA_SEARCH.auth.claims.iss` | string |  |  | `iss` claim. Omitted from the token when unset. |
| `externalApis.OLLAMA_SEARCH.auth.claims.sub` | string |  |  | `sub` claim. Omitted from the token when unset. |
| `externalApis.OLLAMA_SEARCH.auth.claims.aud` | string \| array of string |  |  | `aud` claim, one audience or a list. Omitted from the token when unset. |
| `externalApis.OLLAMA_SEARCH.auth.claims.exp` | integer (> 0) |  | `3600` | Token lifetime in seconds. `iat` is always set. |
| `externalApis.OLLAMA_SEARCH.auth.claims.additionalClaims` | object |  |  | Further claims added to the payload as given. |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.transport</code> — Where the token goes. The credential is named <code>value</code>. Default: <code>Authorization: Bearer &lt;token&gt;</code>.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.transport` | object |  | `{"headers":[{"name":"Authorization","credential":"value","prefix":"Bearer "}]}` | Where the token goes. The credential is named `value`. Default: `Authorization: Bearer <token>`. |
| `externalApis.OLLAMA_SEARCH.auth.transport.headers` | array of one of (see below) |  |  | Headers to send. Each entry carries either a fixed `value` or a `credential`. |
| `externalApis.OLLAMA_SEARCH.auth.transport.queryParams` | array of one of (see below) |  |  | Query parameters to send. Each entry carries either a fixed `value` or a `credential`. |

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.transport.headers[]</code>: one of 2</summary>
<blockquote>

Give exactly one of the shapes below.

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.transport.headers[]</code> — with <code>credential</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.transport.headers[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA_SEARCH.auth.transport.headers[].credential` | string (non-empty) | yes |  | Name of a credential the auth strategy produces: `value`, or for `token-exchange` an `as` name from `tokenExtractor`. |
| `externalApis.OLLAMA_SEARCH.auth.transport.headers[].prefix` | string |  |  | Text put before the credential, e.g. `Bearer `. |
| `externalApis.OLLAMA_SEARCH.auth.transport.headers[].suffix` | string |  |  | Text put after the credential. |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.transport.headers[]</code> — with <code>value</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.transport.headers[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA_SEARCH.auth.transport.headers[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.transport.queryParams[]</code>: one of 2</summary>
<blockquote>

Give exactly one of the shapes below.

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.transport.queryParams[]</code> — with <code>credential</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.transport.queryParams[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA_SEARCH.auth.transport.queryParams[].credential` | string (non-empty) | yes |  | Name of a credential the auth strategy produces: `value`, or for `token-exchange` an `as` name from `tokenExtractor`. |
| `externalApis.OLLAMA_SEARCH.auth.transport.queryParams[].prefix` | string |  |  | Text put before the credential, e.g. `Bearer `. |
| `externalApis.OLLAMA_SEARCH.auth.transport.queryParams[].suffix` | string |  |  | Text put after the credential. |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.transport.queryParams[]</code> — with <code>value</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.transport.queryParams[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA_SEARCH.auth.transport.queryParams[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth</code> — <code>strategy: "api-key"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.strategy` | `"api-key"` | yes |  | Send a static key. A workaround for an upstream with no IdP to issue tokens. |
| `externalApis.OLLAMA_SEARCH.auth.key` | one of (see below) | yes |  | The static key. |
| `externalApis.OLLAMA_SEARCH.auth.transport` | object |  | `{"headers":[{"name":"Authorization","credential":"value","prefix":"Bearer "}]}` | Where the key goes. The credential is named `value`. Default: `Authorization: Bearer <key>`. |

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.key</code>: one of 2</summary>
<blockquote>

Pick the variant with `source`.

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.key</code> — <code>source: "file"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.key.source` | `"file"` | yes |  | Key read from a file, e.g. a Docker secret. Read on every request, so a changed file is picked up. |
| `externalApis.OLLAMA_SEARCH.auth.key.path` | string (non-empty) | yes |  | Path of the key file. |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.key</code> — <code>source: "value"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.key.source` | `"value"` | yes |  | Key carried in the configuration itself, e.g. set from an environment variable. |
| `externalApis.OLLAMA_SEARCH.auth.key.value` | string (non-empty) | yes |  | The key. |

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.transport</code> — Where the key goes. The credential is named <code>value</code>. Default: <code>Authorization: Bearer &lt;key&gt;</code>.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.transport` | object |  | `{"headers":[{"name":"Authorization","credential":"value","prefix":"Bearer "}]}` | Where the key goes. The credential is named `value`. Default: `Authorization: Bearer <key>`. |
| `externalApis.OLLAMA_SEARCH.auth.transport.headers` | array of one of (see below) |  |  | Headers to send. Each entry carries either a fixed `value` or a `credential`. |
| `externalApis.OLLAMA_SEARCH.auth.transport.queryParams` | array of one of (see below) |  |  | Query parameters to send. Each entry carries either a fixed `value` or a `credential`. |

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.transport.headers[]</code>: one of 2</summary>
<blockquote>

Give exactly one of the shapes below.

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.transport.headers[]</code> — with <code>credential</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.transport.headers[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA_SEARCH.auth.transport.headers[].credential` | string (non-empty) | yes |  | Name of a credential the auth strategy produces: `value`, or for `token-exchange` an `as` name from `tokenExtractor`. |
| `externalApis.OLLAMA_SEARCH.auth.transport.headers[].prefix` | string |  |  | Text put before the credential, e.g. `Bearer `. |
| `externalApis.OLLAMA_SEARCH.auth.transport.headers[].suffix` | string |  |  | Text put after the credential. |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.transport.headers[]</code> — with <code>value</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.transport.headers[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA_SEARCH.auth.transport.headers[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.transport.queryParams[]</code>: one of 2</summary>
<blockquote>

Give exactly one of the shapes below.

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.transport.queryParams[]</code> — with <code>credential</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.transport.queryParams[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA_SEARCH.auth.transport.queryParams[].credential` | string (non-empty) | yes |  | Name of a credential the auth strategy produces: `value`, or for `token-exchange` an `as` name from `tokenExtractor`. |
| `externalApis.OLLAMA_SEARCH.auth.transport.queryParams[].prefix` | string |  |  | Text put before the credential, e.g. `Bearer `. |
| `externalApis.OLLAMA_SEARCH.auth.transport.queryParams[].suffix` | string |  |  | Text put after the credential. |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.transport.queryParams[]</code> — with <code>value</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.transport.queryParams[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA_SEARCH.auth.transport.queryParams[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth</code> — <code>strategy: "none"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.strategy` | `"none"` |  |  | No credential is produced. Fixed headers or query parameters may still be sent through `transport`. |
| `externalApis.OLLAMA_SEARCH.auth.transport` | object |  |  | Fixed headers and query parameters, e.g. an API key. |

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.transport</code> — Fixed headers and query parameters, e.g. an API key.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.transport` | object |  |  | Fixed headers and query parameters, e.g. an API key. |
| `externalApis.OLLAMA_SEARCH.auth.transport.headers` | array of object |  |  | Fixed headers to send. |
| `externalApis.OLLAMA_SEARCH.auth.transport.queryParams` | array of object |  |  | Fixed query parameters to send. |

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.transport.headers[]</code> — Fixed headers to send.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.transport.headers` | array of object |  |  | Fixed headers to send. |
| `externalApis.OLLAMA_SEARCH.auth.transport.headers[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA_SEARCH.auth.transport.headers[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.auth.transport.queryParams[]</code> — Fixed query parameters to send.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.auth.transport.queryParams` | array of object |  |  | Fixed query parameters to send. |
| `externalApis.OLLAMA_SEARCH.auth.transport.queryParams[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.OLLAMA_SEARCH.auth.transport.queryParams[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.resilience</code> — Timeout, retry and circuit breaker for requests to this API. Omit to send requests without them.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.resilience` | object |  |  | Timeout, retry and circuit breaker for requests to this API. Omit to send requests without them. |
| `externalApis.OLLAMA_SEARCH.resilience.timeout` | object |  |  | Per-attempt timeout. Omit to disable. |
| `externalApis.OLLAMA_SEARCH.resilience.retry` | object |  |  | Retry policy. Omit to disable. Retries wrap the circuit breaker and the timeout, so each attempt gets its own timeout. |
| `externalApis.OLLAMA_SEARCH.resilience.circuitBreaker` | object |  |  | Sampling circuit breaker. Omit to disable; `{}` enables it with the defaults. |

<details>
<summary><code>externalApis.OLLAMA_SEARCH.resilience.timeout</code> — Per-attempt timeout. Omit to disable.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.resilience.timeout` | object |  |  | Per-attempt timeout. Omit to disable. |
| `externalApis.OLLAMA_SEARCH.resilience.timeout.ms` | integer (≥ 1, ≤ 2147483647) |  | `5000` | Time limit for one attempt, in ms. When it runs out the attempt is aborted through its AbortSignal and rejects. |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.resilience.retry</code> — Retry policy. Omit to disable. Retries wrap the circuit breaker and the timeout, so each attempt gets its own timeout.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.resilience.retry` | object |  |  | Retry policy. Omit to disable. Retries wrap the circuit breaker and the timeout, so each attempt gets its own timeout. |
| `externalApis.OLLAMA_SEARCH.resilience.retry.count` | integer (≥ 0) |  | `0` | Additional attempts after the first one. `0` disables retry. |
| `externalApis.OLLAMA_SEARCH.resilience.retry.backoffMs` | integer (≥ 0, ≤ 2147483647) |  | `250` | Constant delay between attempts, in ms. |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.resilience.circuitBreaker</code> — Sampling circuit breaker. Omit to disable; <code>{}</code> enables it with the defaults.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.resilience.circuitBreaker` | object |  |  | Sampling circuit breaker. Omit to disable; `{}` enables it with the defaults. |
| `externalApis.OLLAMA_SEARCH.resilience.circuitBreaker.halfOpenAfterMs` | integer (≥ 0) |  | `10000` | How long the circuit stays open, in ms, before one trial call is let through (half-open). |
| `externalApis.OLLAMA_SEARCH.resilience.circuitBreaker.threshold` | number (> 0, < 1) |  | `0.5` | Error ratio over the sampling window above which the circuit opens. |
| `externalApis.OLLAMA_SEARCH.resilience.circuitBreaker.samplingDurationMs` | integer (≥ 1) |  | `10000` | Length of the trailing window the error ratio is measured over, in ms. |
| `externalApis.OLLAMA_SEARCH.resilience.circuitBreaker.minimumThroughput` | integer (≥ 1) |  | `5` | Calls per second the window must average before the circuit may open at all. Ignored when `minimumCalls` is set. |
| `externalApis.OLLAMA_SEARCH.resilience.circuitBreaker.minimumCalls` | integer (≥ 1) |  |  | Calls the window must hold before the circuit may open at all; replaces `minimumThroughput`. For a dependency called less than once per second. An old call leaves the window only as newer calls push it out, so with rare calls the window reaches back further than `samplingDurationMs`. |

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.logging</code> — Outbound request logging. Metadata only by default; each payload section is opt-in and redacted before it reaches the logger.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.logging` | object |  | `{"enabled":true,"headers":{"enabled":false,"redactPaths":[]},"query":{"enabled":false,"redactPaths":[]},"request":{"enabled":false,"redactPaths":[]},"response":{"enabled":false,"redactPaths":[]},"stack":false}` | Outbound request logging. Metadata only by default; each payload section is opt-in and redacted before it reaches the logger. |
| `externalApis.OLLAMA_SEARCH.logging.headers` | object |  |  | Request headers. The names of the transport headers the auth config sends are always added to `redactPaths`. |
| `externalApis.OLLAMA_SEARCH.logging.query` | object |  |  | Query parameters, also those written into the path. The names of the transport query parameters the auth config sends are always added to `redactPaths`. |
| `externalApis.OLLAMA_SEARCH.logging.request` | object |  |  | Request body. |
| `externalApis.OLLAMA_SEARCH.logging.response` | object |  |  | Response body. |
| `externalApis.OLLAMA_SEARCH.logging.enabled` | boolean |  | `true` | Log outbound requests. `false` turns the logging off entirely. |
| `externalApis.OLLAMA_SEARCH.logging.stack` | boolean |  | `false` | Include the error stack when a request fails. |

<details>
<summary><code>externalApis.OLLAMA_SEARCH.logging.headers</code> — Request headers. The names of the transport headers the auth config sends are always added to <code>redactPaths</code>.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.logging.headers` | object |  |  | Request headers. The names of the transport headers the auth config sends are always added to `redactPaths`. |
| `externalApis.OLLAMA_SEARCH.logging.headers.enabled` | boolean |  | `false` | Log this section. Off unless switched on. |
| `externalApis.OLLAMA_SEARCH.logging.headers.redactPaths` | array of string (non-empty) |  | `["authorization","Authorization","cookie","Cookie","[\"set-cookie\"]","[\"proxy-authorization\"]","[\"x-api-key\"]"]` | Selectors of the values to censor before logging: `token` (root key), `user.password` (nested path), `items.*.token` (wildcard), `["x-api-key"]` (bracket form, required for a name with a hyphen). |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.logging.query</code> — Query parameters, also those written into the path. The names of the transport query parameters the auth config sends are always added to <code>redactPaths</code>.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.logging.query` | object |  |  | Query parameters, also those written into the path. The names of the transport query parameters the auth config sends are always added to `redactPaths`. |
| `externalApis.OLLAMA_SEARCH.logging.query.enabled` | boolean |  | `false` | Log this section. Off unless switched on. |
| `externalApis.OLLAMA_SEARCH.logging.query.redactPaths` | array of string (non-empty) |  | `[]` | Selectors of the values to censor before logging: `token` (root key), `user.password` (nested path), `items.*.token` (wildcard), `["x-api-key"]` (bracket form, required for a name with a hyphen). |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.logging.request</code> — Request body.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.logging.request` | object |  |  | Request body. |
| `externalApis.OLLAMA_SEARCH.logging.request.enabled` | boolean |  | `false` | Log this section. Off unless switched on. |
| `externalApis.OLLAMA_SEARCH.logging.request.redactPaths` | array of string (non-empty) |  | `[]` | Selectors of the values to censor before logging: `token` (root key), `user.password` (nested path), `items.*.token` (wildcard), `["x-api-key"]` (bracket form, required for a name with a hyphen). |

</blockquote>
</details>

<details>
<summary><code>externalApis.OLLAMA_SEARCH.logging.response</code> — Response body.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.OLLAMA_SEARCH.logging.response` | object |  |  | Response body. |
| `externalApis.OLLAMA_SEARCH.logging.response.enabled` | boolean |  | `false` | Log this section. Off unless switched on. |
| `externalApis.OLLAMA_SEARCH.logging.response.redactPaths` | array of string (non-empty) |  | `[]` | Selectors of the values to censor before logging: `token` (root key), `user.password` (nested path), `items.*.token` (wildcard), `["x-api-key"]` (bracket form, required for a name with a hyphen). |

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

## database

The Postgres database this service owns: schema, index and search.

Required.

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `database.host` | string (non-empty) | yes |  | Postgres host. |
| `database.port` | integer (> 0) |  | `5432` | Postgres port. |
| `database.database` | string (non-empty) | yes |  | Database name. One database per environment: migrations run on it at boot. |
| `database.user` | string (non-empty) | yes |  | Role the service connects as. |
| `database.password` | string (non-empty) | yes |  | Password of `user`. |
| `database.sslMode` | `"DISABLE"` \| `"REQUIRE"` \| `"VERIFY_FULL"` |  | `"DISABLE"` | TLS towards Postgres. CloudNativePG serves TLS with its own CA: REQUIRE encrypts without verifying it. |
| `database.caFile` | string |  |  | PEM bundle to verify the server against. Required for VERIFY_FULL. |
| `database.pool` | object |  | `{}` | Connection pool (`pg.Pool`). |
| `database.statementTimeoutMs` | integer (> 0) |  | `30000` | Postgres `statement_timeout` set on every connection: a longer statement is cancelled. |

<details>
<summary><code>database.pool</code> — Connection pool (<code>pg.Pool</code>).</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `database.pool` | object |  | `{}` | Connection pool (`pg.Pool`). |
| `database.pool.max` | integer (> 0) |  | `5` | One connection is held for the whole indexing run (the advisory lock lives on it). |
| `database.pool.idleTimeoutMs` | integer (≥ 0) |  | `30000` | How long an idle connection stays open before the pool closes it (pg `idleTimeoutMillis`). |
| `database.pool.connectionTimeoutMs` | integer (> 0) |  | `5000` | How long acquiring a new connection may take before it fails (pg `connectionTimeoutMillis`). |

</blockquote>
</details>

## migrations

Database migrations at server start: APPLY applies pending migrations, creates the declared model indexes and knowledge base rows; VERIFY applies nothing and refuses to start while a migration is pending or the declared state differs. The `migrate up` command always applies.

Optional. Default `{}`.

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `migrations.mode` | `"APPLY"` \| `"VERIFY"` |  | `"APPLY"` | `APPLY` applies every pending migration and creates what the app declares. `VERIFY` changes nothing and refuses to start while any of that is missing |

## github

GitHub credentials — an App or a token — for every knowledge base with source GIT that has no `git.github` of its own.

Optional.

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `github` | one of (see below) |  |  | GitHub credentials — an App or a token — for every knowledge base with source GIT that has no `git.github` of its own. |

<details>
<summary><code>github</code>: one of 2</summary>
<blockquote>

Pick the variant with `type`.

<details>
<summary><code>github</code> — <code>type: "app"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `github.baseUrl` | string (uri) |  | `"https://api.github.com"` | GitHub REST API base URL, passed to Octokit. |
| `github.timeoutMs` | integer (> 0) |  | `15000` | Per attempt: each retry gets its own. A rate-limit wait between attempts is not counted. |
| `github.retries` | integer (≥ 0, ≤ 10) |  | `3` | Octokit retries server errors with backoff; rate limits are waited out separately. |
| `github.type` | `"app"` | yes |  | `app`: authenticate as a GitHub App. The default when `type` is left out. |
| `github.clientId` | string (non-empty) | yes |  | The App's client ID — the JWT issuer GitHub expects. |
| `github.privateKey` | one of (see below) | yes |  | PEM as GitHub issues it (PKCS#1); PKCS#8 works too. |

<details>
<summary><code>github.privateKey</code>: one of 2</summary>
<blockquote>

Pick the variant with `source`.

<details>
<summary><code>github.privateKey</code> — <code>source: "value"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `github.privateKey.source` | `"value"` | yes |  | `value`: the secret is inline. |
| `github.privateKey.value` | string (non-empty) | yes |  | The secret itself. |

</blockquote>
</details>

<details>
<summary><code>github.privateKey</code> — <code>source: "file"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `github.privateKey.source` | `"file"` | yes |  | `file`: the secret is read from a file, e.g. a mounted Kubernetes secret. |
| `github.privateKey.path` | string (non-empty) | yes |  | Path of the file holding the secret; surrounding whitespace is trimmed. |

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>github</code> — <code>type: "token"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `github.baseUrl` | string (uri) |  | `"https://api.github.com"` | GitHub REST API base URL, passed to Octokit. |
| `github.timeoutMs` | integer (> 0) |  | `15000` | Per attempt: each retry gets its own. A rate-limit wait between attempts is not counted. |
| `github.retries` | integer (≥ 0, ≤ 10) |  | `3` | Octokit retries server errors with backoff; rate limits are waited out separately. |
| `github.type` | `"token"` | yes |  | `token`: authenticate with a token, e.g. a fine-grained personal access token. A knowledge base using one must set `git.repository`. |
| `github.token` | one of (see below) | yes |  | Needs Contents: read and write, and Metadata: read, on the repository. |

<details>
<summary><code>github.token</code>: one of 2</summary>
<blockquote>

Pick the variant with `source`.

<details>
<summary><code>github.token</code> — <code>source: "value"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `github.token.source` | `"value"` | yes |  | `value`: the secret is inline. |
| `github.token.value` | string (non-empty) | yes |  | The secret itself. |

</blockquote>
</details>

<details>
<summary><code>github.token</code> — <code>source: "file"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `github.token.source` | `"file"` | yes |  | `file`: the secret is read from a file, e.g. a mounted Kubernetes secret. |
| `github.token.path` | string (non-empty) | yes |  | Path of the file holding the secret; surrounding whitespace is trimmed. |

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

## embeddings

Embedding models served by Ollama.

Optional. Default `{}`.

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `embeddings.models` | array of object |  | `[]` | Embedding models a knowledge base may name in its `models`. Names must be unique. Empty: every knowledge base is full-text only. |
| `embeddings.batchSize` | integer (> 0, ≤ 256) |  | `16` | Chunks per Ollama embed call. |
| `embeddings.keepAlive` | string |  | `"1m"` | Ollama keep_alive: long enough that a run does not reload the model per batch, short enough that a chat model on the same node gets its memory back. |

<details>
<summary><code>embeddings.models[]</code> — Embedding models a knowledge base may name in its <code>models</code>. Names must be unique. Empty: every knowledge base is full-text only.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `embeddings.models` | array of object |  | `[]` | Embedding models a knowledge base may name in its `models`. Names must be unique. Empty: every knowledge base is full-text only. |
| `embeddings.models[].name` | string (non-empty) | yes |  | Ollama model tag, e.g. `embeddinggemma:300m`. Stored in `embeddings.model`. |
| `embeddings.models[].dimensions` | integer (> 0, ≤ 2000) | yes |  | Vector length the model returns. It becomes the cast in this model's HNSW index, so a mismatch fails the first insert instead of silently mixing lengths. pgvector indexes `vector` up to 2000 dimensions. |
| `embeddings.models[].documentTemplate` | string (includes, pattern `\{text\}`) |  | `"{text}"` | What a chunk is sent as; must contain `{text}`. `{title}` is the document title (`none` when it has none, as the embeddinggemma model card prescribes); `{text}` is the heading path, a blank line and the body. Task prefixes are part of the model contract — embeddinggemma scores worse without them. Changing a template changes every vector: give the model a new entry instead. |
| `embeddings.models[].queryTemplate` | string (includes, pattern `\{query\}`) |  | `"{query}"` | What a question is sent as; must contain `{query}`, the question. See `documentTemplate`. |

</blockquote>
</details>

## knowledgeBases

Every knowledge base this service indexes and serves.

Required.

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `knowledgeBases` | array of object (at least 1 item) | yes |  | Every knowledge base this service indexes and serves. |

<details>
<summary><code>knowledgeBases[]</code> — Every knowledge base this service indexes and serves.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `knowledgeBases` | array of object (at least 1 item) | yes |  | Every knowledge base this service indexes and serves. |
| `knowledgeBases[].id` | string (pattern `^[a-z][a-z0-9-]{0,31}$`) | yes |  | The local handle: stored in `documents.kb`; what callers pass as `kb`. Not the id links name, which the source declares in `kb.yaml` at its root. |
| `knowledgeBases[].contentType` | `"MARKDOWN"` |  | `"MARKDOWN"` | Picks the chunker. `MARKDOWN`: Markdown with optional YAML frontmatter, chunked at H2/H3. A fallback: `contentType` in the repository's `kb.yaml` wins. |
| `knowledgeBases[].tsConfig` | string (pattern `^[a-z_]+$`) |  | `"english"` | Postgres text search configuration for this KB's full-text index, e.g. `english`, `simple`. |
| `knowledgeBases[].models` | array of string (non-empty) |  | `[]` | Embedding models this KB is embedded with, by `embeddings.models[].name`; each must be declared there. The **first** answers questions; the others are built alongside for comparison. Empty means full-text only. |
| `knowledgeBases[].roles` | object | yes |  | Who may do what in this KB: each level (`READER`, `EDITOR`, `ADMIN`) mapped to the IdP roles that grant it, one string or a list. Levels are independent — list a role under every level it should hold. |
| `knowledgeBases[].conventionsPath` | string (non-empty, pattern `^[^/]`) |  |  | The file in the source that holds this KB's house rules — formats, frontmatter, areas, naming — e.g. `README.md`, without a leading `/`. `GET /conventions` serves it, read from the source as it is now, so it need not be under the content root. A fallback: `conventionsPath` in `kb.yaml` wins. Unset in both: the KB publishes none. |
| `knowledgeBases[].skillsPath` | string (pattern `^(?:(?!\.\.?\/)[^/]+\/)+$`) |  |  | The folder in the source that holds this KB's skills, ending in `/`, e.g. `skills/`: each skill is a folder with a `SKILL.md`. `GET /skills` serves them as they are at the indexed revision, and nothing under it is indexed or written through the API. A fallback: `skillsPath` in `kb.yaml` wins. Unset in both: the KB serves none. |
| `knowledgeBases[].chunking` | object |  | `{}` | How documents are cut into chunks. |
| `knowledgeBases[].links` | object |  | `{}` | Which documents' links are recorded. |
| `knowledgeBases[].layout` | `"OKF_V0_3"` |  |  | The convention the content follows. `OKF_V0_3`: an OKF v0.3 bundle — `index.md` and `log.md` at any level, and files and folders whose names start with `.`, are not indexed; a file without `type` is still indexed; every other OKF rule comes from the KB's schemas. Needs a source whose documents have paths. A fallback: `layout: OKF` in `kb.yaml` wins, its version read from `okf_version` in the content root's `index.md`. Unset in both: no convention. |
| `knowledgeBases[].source` | `"GIT"` | yes |  | `GIT`: documents are read from a GitHub repository. |
| `knowledgeBases[].git` | object | yes |  | The GitHub repository this knowledge base is read from. |

<details>
<summary><code>knowledgeBases[].roles</code> — Who may do what in this KB: each level (<code>READER</code>, <code>EDITOR</code>, <code>ADMIN</code>) mapped to the IdP roles that grant it, one string or a list. Levels are independent — list a role under every level it should hold.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `knowledgeBases[].roles` | object | yes |  | Who may do what in this KB: each level (`READER`, `EDITOR`, `ADMIN`) mapped to the IdP roles that grant it, one string or a list. Levels are independent — list a role under every level it should hold. |
| `knowledgeBases[].roles.READER` | array of string (non-empty) (at least 1 item) | yes |  | IdP roles that may search and read this knowledge base, its status and conventions. |
| `knowledgeBases[].roles.EDITOR` | array of string (non-empty) (at least 1 item) | yes |  | IdP roles that may create, rewrite and delete documents here. |
| `knowledgeBases[].roles.ADMIN` | array of string (non-empty) (at least 1 item) | yes |  | IdP roles that may start an indexing run of this knowledge base. |

</blockquote>
</details>

<details>
<summary><code>knowledgeBases[].chunking</code> — How documents are cut into chunks.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `knowledgeBases[].chunking` | object |  | `{}` | How documents are cut into chunks. |
| `knowledgeBases[].chunking.maxChars` | integer (≥ 200) |  | `3000` | A section longer than this is split at paragraph boundaries, the heading kept on every part. 3000 is what the model measurement ran with: chunks p50 721, p95 2719, max 3226 characters on the development KB — inside embeddinggemma's 2k-token context. |
| `knowledgeBases[].chunking.overlapChars` | integer (≥ 0) |  | `0` | Trailing paragraphs of one part repeated at the start of the next, up to this length. |

</blockquote>
</details>

<details>
<summary><code>knowledgeBases[].links</code> — Which documents' links are recorded.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `knowledgeBases[].links` | object |  | `{}` | Which documents' links are recorded. |
| `knowledgeBases[].links.exclude` | array of string (non-empty) |  | `[]` | Globs over a document's path from the source's root, e.g. `**/CHANGELOG.md`. A matching document is indexed and searched, but its links are not recorded. A fallback: `links.exclude` in `kb.yaml` wins. |

</blockquote>
</details>

<details>
<summary><code>knowledgeBases[].git</code> — The GitHub repository this knowledge base is read from.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `knowledgeBases[].git` | object | yes |  | The GitHub repository this knowledge base is read from. |
| `knowledgeBases[].git.branch` | string (non-empty) |  |  | Branch to index. Defaults to the repository's default branch. |
| `knowledgeBases[].git.contentRoot` | string (pattern `^(?:(?!\.\.?\/)[^/]+\/)+$`) |  |  | The folder holding this KB's content, e.g. `content/`; any structure inside it. Indexed, and the only place the write routes write. The rest of the repository (generated HTML, `.ok/`, CI, README) is neither, except `mirrorRoot`. A fallback: the repository's own `.ok/config.yml` `content.dir`, or `contentRoot` in `kb.yaml`, wins. |
| `knowledgeBases[].git.mirrorRoot` | string (pattern `^(?:(?!\.\.?\/)[^/]+\/)+$`) |  |  | A folder of read-only copies of other repositories' docs, e.g. `copies/`; indexed beside `contentRoot`, never written. Neither root may lie inside the other. A fallback: `mirror.root` in `kb.yaml` wins. |
| `knowledgeBases[].git.exclude` | array of string |  | `[]` | Path prefixes never indexed, even under a root — e.g. `content/drafts/`. A fallback: `exclude` in `kb.yaml` wins. |
| `knowledgeBases[].git.extensions` | array of string (starts_with, pattern `^\..*`) |  | `[".md"]` | File extensions to index, each starting with `.`. A file is indexed when its path is under `contentRoot` or `mirrorRoot`, ends in one of these, and is under no `exclude` prefix. A fallback: `extensions` in `kb.yaml` wins. |
| `knowledgeBases[].git.repository` | string (pattern `^[A-Za-z0-9_-]+\/[A-Za-z0-9._-]+$`) |  |  | `owner/name` of the repository to read, from those the App covers, compared case-insensitively. Required when the App covers several, and always with a token. Comes from a secret, never from values. |
| `knowledgeBases[].git.github` | one of (see below) |  |  | The GitHub App or token of this knowledge base. Defaults to the root `github`. |

<details>
<summary><code>knowledgeBases[].git.github</code>: one of 2</summary>
<blockquote>

Pick the variant with `type`.

<details>
<summary><code>knowledgeBases[].git.github</code> — <code>type: "app"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `knowledgeBases[].git.github.baseUrl` | string (uri) |  | `"https://api.github.com"` | GitHub REST API base URL, passed to Octokit. |
| `knowledgeBases[].git.github.timeoutMs` | integer (> 0) |  | `15000` | Per attempt: each retry gets its own. A rate-limit wait between attempts is not counted. |
| `knowledgeBases[].git.github.retries` | integer (≥ 0, ≤ 10) |  | `3` | Octokit retries server errors with backoff; rate limits are waited out separately. |
| `knowledgeBases[].git.github.type` | `"app"` | yes |  | `app`: authenticate as a GitHub App. The default when `type` is left out. |
| `knowledgeBases[].git.github.clientId` | string (non-empty) | yes |  | The App's client ID — the JWT issuer GitHub expects. |
| `knowledgeBases[].git.github.privateKey` | one of (see below) | yes |  | PEM as GitHub issues it (PKCS#1); PKCS#8 works too. |

<details>
<summary><code>knowledgeBases[].git.github.privateKey</code>: one of 2</summary>
<blockquote>

Pick the variant with `source`.

<details>
<summary><code>knowledgeBases[].git.github.privateKey</code> — <code>source: "value"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `knowledgeBases[].git.github.privateKey.source` | `"value"` | yes |  | `value`: the secret is inline. |
| `knowledgeBases[].git.github.privateKey.value` | string (non-empty) | yes |  | The secret itself. |

</blockquote>
</details>

<details>
<summary><code>knowledgeBases[].git.github.privateKey</code> — <code>source: "file"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `knowledgeBases[].git.github.privateKey.source` | `"file"` | yes |  | `file`: the secret is read from a file, e.g. a mounted Kubernetes secret. |
| `knowledgeBases[].git.github.privateKey.path` | string (non-empty) | yes |  | Path of the file holding the secret; surrounding whitespace is trimmed. |

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>knowledgeBases[].git.github</code> — <code>type: "token"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `knowledgeBases[].git.github.baseUrl` | string (uri) |  | `"https://api.github.com"` | GitHub REST API base URL, passed to Octokit. |
| `knowledgeBases[].git.github.timeoutMs` | integer (> 0) |  | `15000` | Per attempt: each retry gets its own. A rate-limit wait between attempts is not counted. |
| `knowledgeBases[].git.github.retries` | integer (≥ 0, ≤ 10) |  | `3` | Octokit retries server errors with backoff; rate limits are waited out separately. |
| `knowledgeBases[].git.github.type` | `"token"` | yes |  | `token`: authenticate with a token, e.g. a fine-grained personal access token. A knowledge base using one must set `git.repository`. |
| `knowledgeBases[].git.github.token` | one of (see below) | yes |  | Needs Contents: read and write, and Metadata: read, on the repository. |

<details>
<summary><code>knowledgeBases[].git.github.token</code>: one of 2</summary>
<blockquote>

Pick the variant with `source`.

<details>
<summary><code>knowledgeBases[].git.github.token</code> — <code>source: "value"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `knowledgeBases[].git.github.token.source` | `"value"` | yes |  | `value`: the secret is inline. |
| `knowledgeBases[].git.github.token.value` | string (non-empty) | yes |  | The secret itself. |

</blockquote>
</details>

<details>
<summary><code>knowledgeBases[].git.github.token</code> — <code>source: "file"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `knowledgeBases[].git.github.token.source` | `"file"` | yes |  | `file`: the secret is read from a file, e.g. a mounted Kubernetes secret. |
| `knowledgeBases[].git.github.token.path` | string (non-empty) | yes |  | Path of the file holding the secret; surrounding whitespace is trimmed. |

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

## indexer

The background indexing loop.

Optional. Default `{}`.

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `indexer.enabled` | boolean |  | `true` | Runs the background loop. POST /reindex works either way. |
| `indexer.intervalMs` | integer (≥ 10000) |  | `300000` | Pause between the end of one run and the start of the next. |
| `indexer.initialDelayMs` | integer (≥ 0) |  | `5000` | Delay from startup to the first run of the background loop. |
| `indexer.fetchConcurrency` | integer (≥ 1, ≤ 16) |  | `4` | Source documents fetched in parallel. |
| `indexer.maxScheduledEmbeddings` | integer (≥ 0) |  | `300` | Largest embedding backlog a scheduled run takes on, per model. A bigger one — a new model, a first build, a large import — waits for `POST /reindex`: a full embed saturates the Ollama node for ~25 minutes and evicts its chat model, so it is started by hand. |

## parser

The limits of the separate process that parses documents. A write that exceeds one is refused, an indexed document is skipped.

Optional. Default `{}`.

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `parser.timeoutMs` | integer (≥ 1000) |  | `10000` | Longest time one document may take. Documents are processed one at a time, so this is also how long a write may wait for another document. |
| `parser.maxHeapMb` | integer (≥ 64) |  | `128` | JavaScript heap of the process, in MB. Its whole memory is larger; leave room for it in the container's memory limit. |

## search

Hybrid search tuning.

Optional. Default `{}`.

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `search.defaultLimit` | integer (≥ 1, ≤ 50) |  | `10` | Results returned by `GET /search` when the request sets no `limit`. |
| `search.candidates` | integer (≥ 10, ≤ 500) |  | `50` | Hits taken from each leg (full-text, the vector model) before fusion. |
| `search.rrfK` | integer (≥ 1) |  | `60` | Reciprocal rank fusion constant: score = Σ weight / (k + rank). |
| `search.weights` | object |  | `{}` | Per-leg RRF weights. The default is vector only: in the model measurement (16 real questions, embeddinggemma) vector alone scored MRR 0.86 and plain RRF with the full-text leg 0.79. Measure before raising `fullText` — `GET /search` takes per-request weights for exactly that. |
| `search.fullTextMatch` | `"ANY"` \| `"ALL"` |  | `"ANY"` | How question terms combine in the full-text leg. |

<details>
<summary><code>search.weights</code> — Per-leg RRF weights. The default is vector only: in the model measurement (16 real questions, embeddinggemma) vector alone scored MRR 0.86 and plain RRF with the full-text leg 0.79. Measure before raising <code>fullText</code> — <code>GET /search</code> takes per-request weights for exactly that.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `search.weights` | object |  | `{}` | Per-leg RRF weights. The default is vector only: in the model measurement (16 real questions, embeddinggemma) vector alone scored MRR 0.86 and plain RRF with the full-text leg 0.79. Measure before raising `fullText` — `GET /search` takes per-request weights for exactly that. |
| `search.weights.fullText` | number (≥ 0, ≤ 10) |  | `0` | RRF weight of the full-text leg. At 0 it still runs, at weight 1, for chunks with no vector yet, and for knowledge bases with no model or when the vector leg is off. |
| `search.weights.vector` | number (≥ 0, ≤ 10) |  | `1` | RRF weight of the vector leg: each knowledge base's first model, or the model the request names. 0 drops the leg. |

</blockquote>
</details>

## facets

The facets of the documents a knowledge base holds.

Optional. Default `{}`.

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `facets.maxDistinctValues` | integer (≥ 1, ≤ 500) |  | `50` | A metadata or computed key with more distinct values than this is listed by `GET /documents/facets` without its values: only how many it has. |

## health

Health endpoint configuration.

Optional.

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `health.checkTimeoutMs` | integer (≥ 1, ≤ 2147483647) |  | `2000` | Deadline per health check, in ms. A check that takes longer reports `fail` with detail `timeout`. Keep it below the readiness probe timeoutSeconds. |
| `health.cacheTtlMs` | integer (≥ 0) |  | `1000` | How long an evaluated result is reused, in ms, so concurrent and closely spaced probes share one evaluation. `0` disables reuse. |
| `health.exposeDetail` | boolean |  | `true` | When `false`, `GET /health` returns the status alone, without the per-check breakdown. |

## logger

Logger configuration.

Optional.

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `logger.enabled` | boolean |  | `true` | Write logs at all. `false` silences every log call, application and HTTP request logs alike. |
| `logger.level` | `"fatal"` \| `"error"` \| `"warn"` \| `"info"` \| `"debug"` \| `"trace"` |  | `"info"` | Logging level. |
| `logger.requests` | object |  | `{}` | HTTP request logging: one entry per handled request under scope `HTTP_REQUEST`, written when the response closes, with `reqId`, `method`, `url`, `status` and `duration` (ms). Status below 400 logs `info` "Request completed"; 400 and above logs `error` "Request failed" with the error fields. A client that disconnects before the response is finished gives `warn` "Request aborted", without `response`, and without `status` unless the headers were already sent. |

<details>
<summary><code>logger.requests</code> — HTTP request logging: one entry per handled request under scope <code>HTTP_REQUEST</code>, written when the response closes, with <code>reqId</code>, <code>method</code>, <code>url</code>, <code>status</code> and <code>duration</code> (ms). Status below 400 logs <code>info</code> "Request completed"; 400 and above logs <code>error</code> "Request failed" with the error fields. A client that disconnects before the response is finished gives <code>warn</code> "Request aborted", without <code>response</code>, and without <code>status</code> unless the headers were already sent.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `logger.requests` | object |  | `{}` | HTTP request logging: one entry per handled request under scope `HTTP_REQUEST`, written when the response closes, with `reqId`, `method`, `url`, `status` and `duration` (ms). Status below 400 logs `info` "Request completed"; 400 and above logs `error` "Request failed" with the error fields. A client that disconnects before the response is finished gives `warn` "Request aborted", without `response`, and without `status` unless the headers were already sent. |
| `logger.requests.enabled` | boolean |  | `true` | Write one log entry per handled HTTP request. `false` stops request logging only; application log calls are unaffected. |
| `logger.requests.headers` | object |  |  | Request headers, logged as `headers`. Credential headers (`authorization`, `cookie`, `set-cookie`, `proxy-authorization`, `x-api-key`) are redacted by default; a configured `redactPaths` replaces that list, so `[]` logs them raw. |
| `logger.requests.query` | object |  |  | Parsed query-string parameters, logged as `query`. The logged `url` never carries the query string. |
| `logger.requests.request` | object |  |  | Request body, logged as `request`. Bodies with a text content type (none, `text/*`, JSON, XML, GraphQL, JavaScript, form-urlencoded, `+json`, `+xml`) are logged; any other body is logged as `[[ BINARY ]]`. |
| `logger.requests.response` | object |  |  | Response body, logged as `response`, after the same Ts.ED serialisation the client receives, so `redactPaths` match wire names. A non-text content type is logged as `[[ BINARY ]]`; a body that cannot be serialised, as `[[ UNSERIALIZABLE ]]`. |
| `logger.requests.stack` | boolean |  | `true` | Add `error_stack` to the entry of a failed request (status 400 or above) when the thrown value is an `Error` or has a string `message`. |
| `logger.requests.ignorePaths` | array of string |  | `["/health","/healthz"]` | Request paths that get no log entry. Each is a case-sensitive prefix matched on whole path segments against the path without its query string: `/health` matches `/health` and `/health/live`, not `/healthcheck`. A trailing slash is ignored, so `/` matches every path. |

<details>
<summary><code>logger.requests.headers</code> — Request headers, logged as <code>headers</code>. Credential headers (<code>authorization</code>, <code>cookie</code>, <code>set-cookie</code>, <code>proxy-authorization</code>, <code>x-api-key</code>) are redacted by default; a configured <code>redactPaths</code> replaces that list, so <code>[]</code> logs them raw.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `logger.requests.headers` | object |  |  | Request headers, logged as `headers`. Credential headers (`authorization`, `cookie`, `set-cookie`, `proxy-authorization`, `x-api-key`) are redacted by default; a configured `redactPaths` replaces that list, so `[]` logs them raw. |
| `logger.requests.headers.enabled` | boolean |  | `true` | Include this field in the output. `false` omits the field entirely; it never means logging it unredacted. |
| `logger.requests.headers.redactPaths` | array of string (non-empty) |  | `["authorization","cookie","[\"set-cookie\"]","[\"proxy-authorization\"]","[\"x-api-key\"]"]` | Path selectors whose values are replaced with `***` before the field is written: `token` (root key), `user.password` (nested path), `items.*.token` (wildcard), `["set-cookie"]` (bracket form, required for names that are not identifiers, such as ones with a hyphen). A configured list replaces the default; it is never merged with it, and `[]` redacts nothing. |

</blockquote>
</details>

<details>
<summary><code>logger.requests.query</code> — Parsed query-string parameters, logged as <code>query</code>. The logged <code>url</code> never carries the query string.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `logger.requests.query` | object |  |  | Parsed query-string parameters, logged as `query`. The logged `url` never carries the query string. |
| `logger.requests.query.enabled` | boolean |  | `true` | Include this field in the output. `false` omits the field entirely; it never means logging it unredacted. |
| `logger.requests.query.redactPaths` | array of string (non-empty) |  | `[]` | Path selectors whose values are replaced with `***` before the field is written: `token` (root key), `user.password` (nested path), `items.*.token` (wildcard), `["set-cookie"]` (bracket form, required for names that are not identifiers, such as ones with a hyphen). A configured list replaces the default; it is never merged with it, and `[]` redacts nothing. |

</blockquote>
</details>

<details>
<summary><code>logger.requests.request</code> — Request body, logged as <code>request</code>. Bodies with a text content type (none, <code>text/*</code>, JSON, XML, GraphQL, JavaScript, form-urlencoded, <code>+json</code>, <code>+xml</code>) are logged; any other body is logged as <code>[[ BINARY ]]</code>.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `logger.requests.request` | object |  |  | Request body, logged as `request`. Bodies with a text content type (none, `text/*`, JSON, XML, GraphQL, JavaScript, form-urlencoded, `+json`, `+xml`) are logged; any other body is logged as `[[ BINARY ]]`. |
| `logger.requests.request.enabled` | boolean |  | `true` | Include this field in the output. `false` omits the field entirely; it never means logging it unredacted. |
| `logger.requests.request.redactPaths` | array of string (non-empty) |  | `[]` | Path selectors whose values are replaced with `***` before the field is written: `token` (root key), `user.password` (nested path), `items.*.token` (wildcard), `["set-cookie"]` (bracket form, required for names that are not identifiers, such as ones with a hyphen). A configured list replaces the default; it is never merged with it, and `[]` redacts nothing. |

</blockquote>
</details>

<details>
<summary><code>logger.requests.response</code> — Response body, logged as <code>response</code>, after the same Ts.ED serialisation the client receives, so <code>redactPaths</code> match wire names. A non-text content type is logged as <code>[[ BINARY ]]</code>; a body that cannot be serialised, as <code>[[ UNSERIALIZABLE ]]</code>.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `logger.requests.response` | object |  |  | Response body, logged as `response`, after the same Ts.ED serialisation the client receives, so `redactPaths` match wire names. A non-text content type is logged as `[[ BINARY ]]`; a body that cannot be serialised, as `[[ UNSERIALIZABLE ]]`. |
| `logger.requests.response.enabled` | boolean |  | `true` | Include this field in the output. `false` omits the field entirely; it never means logging it unredacted. |
| `logger.requests.response.redactPaths` | array of string (non-empty) |  | `[]` | Path selectors whose values are replaced with `***` before the field is written: `token` (root key), `user.password` (nested path), `items.*.token` (wildcard), `["set-cookie"]` (bracket form, required for names that are not identifiers, such as ones with a hyphen). A configured list replaces the default; it is never merged with it, and `[]` redacts nothing. |

</blockquote>
</details>

</blockquote>
</details>

## otel

OpenTelemetry configuration.

Optional.

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `otel.debug` | boolean |  |  | Enable OTEL SDK debug logging via DiagConsoleLogger. |
| `otel.resourceAttributes` | map of name → string \| number \| boolean |  |  | Extra resource attributes on every span, metric and log record, e.g. `{ "deployment.environment.name": "production" }`. Values are strings, numbers or booleans. `service.name` and `service.version` are not allowed. |
| `otel.traces` | object |  |  | Trace export over OTLP/HTTP (batched). Omitted or disabled: no traces are exported. |
| `otel.metrics` | object |  |  | Metric export over OTLP/HTTP (periodic). Omitted or disabled: no metrics are exported. |
| `otel.logs` | object |  |  | Log record export over OTLP/HTTP (batched). Omitted or disabled: no log records are exported. |

<details>
<summary><code>otel.traces</code> — Trace export over OTLP/HTTP (batched). Omitted or disabled: no traces are exported.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `otel.traces` | object |  |  | Trace export over OTLP/HTTP (batched). Omitted or disabled: no traces are exported. |
| `otel.traces.enabled` | boolean |  |  | Set to `false` to disable. Keys marked required are required only when this is `true`. |
| `otel.traces.exporter` | object | yes |  | OTLP/HTTP exporter configuration. Required when traces are enabled. |

<details>
<summary><code>otel.traces.exporter</code> — OTLP/HTTP exporter configuration. Required when traces are enabled.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `otel.traces.exporter` | object | yes |  | OTLP/HTTP exporter configuration. Required when traces are enabled. |
| `otel.traces.exporter.url` | string (uri) | yes |  | Address of the OTLP/HTTP collector, `http` or `https`, with the path. Used as it is: usually it ends with `/v1/traces`. |

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>otel.metrics</code> — Metric export over OTLP/HTTP (periodic). Omitted or disabled: no metrics are exported.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `otel.metrics` | object |  |  | Metric export over OTLP/HTTP (periodic). Omitted or disabled: no metrics are exported. |
| `otel.metrics.enabled` | boolean |  |  | Set to `false` to disable. Keys marked required are required only when this is `true`. |
| `otel.metrics.exporter` | object | yes |  | OTLP/HTTP exporter configuration. Required when metrics are enabled. |

<details>
<summary><code>otel.metrics.exporter</code> — OTLP/HTTP exporter configuration. Required when metrics are enabled.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `otel.metrics.exporter` | object | yes |  | OTLP/HTTP exporter configuration. Required when metrics are enabled. |
| `otel.metrics.exporter.url` | string (uri) | yes |  | Address of the OTLP/HTTP collector, `http` or `https`, with the path. Used as it is: usually it ends with `/v1/metrics`. |

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>otel.logs</code> — Log record export over OTLP/HTTP (batched). Omitted or disabled: no log records are exported.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `otel.logs` | object |  |  | Log record export over OTLP/HTTP (batched). Omitted or disabled: no log records are exported. |
| `otel.logs.enabled` | boolean |  |  | Set to `false` to disable. Keys marked required are required only when this is `true`. |
| `otel.logs.exporter` | object | yes |  | OTLP/HTTP exporter configuration. Required when logs are enabled. |

<details>
<summary><code>otel.logs.exporter</code> — OTLP/HTTP exporter configuration. Required when logs are enabled.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `otel.logs.exporter` | object | yes |  | OTLP/HTTP exporter configuration. Required when logs are enabled. |
| `otel.logs.exporter.url` | string (uri) | yes |  | Address of the OTLP/HTTP collector, `http` or `https`, with the path. Used as it is: usually it ends with `/v1/logs`. |

</blockquote>
</details>

</blockquote>
</details>

## auth

Authentication configuration.

Required.

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `auth.IDP` | one of (see below) | yes |  | How callers of the routes guarded by this method are verified. |

<details>
<summary><code>auth.IDP</code>: one of 3</summary>
<blockquote>

Pick the variant with `type`.

<details>
<summary><code>auth.IDP</code> — <code>type: "bearer-jwt"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `auth.IDP.type` | `"bearer-jwt"` | yes |  | Verify a bearer JWT from the `Authorization` header. |
| `auth.IDP.trustedIssuers` | array of object (at least 1 item) | yes |  | Issuers whose tokens are accepted. At least one; each `issuer` at most once. A token is matched to a row by its `iss`. |

<details>
<summary><code>auth.IDP.trustedIssuers[]</code> — Issuers whose tokens are accepted. At least one; each <code>issuer</code> at most once. A token is matched to a row by its <code>iss</code>.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `auth.IDP.trustedIssuers` | array of object (at least 1 item) | yes |  | Issuers whose tokens are accepted. At least one; each `issuer` at most once. A token is matched to a row by its `iss`. |
| `auth.IDP.trustedIssuers[].name` | string (non-empty) | yes |  | Label for this issuer in the boot log. Not matched against anything. |
| `auth.IDP.trustedIssuers[].issuer` | string (non-empty) | yes |  | Exact `iss` value to match, compared as a string. Never normalised: a trailing slash matters. |
| `auth.IDP.trustedIssuers[].audience` | string (non-empty) | yes |  | Audience (`aud`) this service answers to. Tokens minted for another audience are refused. |
| `auth.IDP.trustedIssuers[].key` | one of (see below) | yes |  | Key that verifies token signatures from this issuer. |
| `auth.IDP.trustedIssuers[].subjectKind` | `"human"` \| `"service"` \| `"device"` |  | `"human"` | Caller class that tokens from this issuer represent, stamped onto the principal. |
| `auth.IDP.trustedIssuers[].rolesClaim` | string (non-empty) |  | `"roles"` | Token claim the roles are read from. A token without it has no roles. |

<details>
<summary><code>auth.IDP.trustedIssuers[].key</code>: one of 2</summary>
<blockquote>

Pick the variant with `source`.

<details>
<summary><code>auth.IDP.trustedIssuers[].key</code> — <code>source: "value"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `auth.IDP.trustedIssuers[].key.source` | `"value"` | yes |  | Inline key, carried in the configuration itself. |
| `auth.IDP.trustedIssuers[].key.algorithm` | `"HS256"` \| `"HS384"` \| `"HS512"` \| `"RS256"` \| `"RS384"` \| `"RS512"` \| `"PS256"` \| `"PS384"` \| `"PS512"` \| `"ES256"` \| `"ES384"` \| `"ES512"` \| `"EdDSA"` \| `"Ed25519"` |  | `"HS256"` | Algorithm this key is for, and the only one accepted from this issuer. The `alg` in the token header is never trusted on its own. |
| `auth.IDP.trustedIssuers[].key.value` | string (non-empty) | yes |  | For `HS*`: the shared secret. Otherwise: a PEM-encoded public key that fits `algorithm`, starting with `-----BEGIN PUBLIC KEY-----`. |

</blockquote>
</details>

<details>
<summary><code>auth.IDP.trustedIssuers[].key</code> — <code>source: "jwks"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `auth.IDP.trustedIssuers[].key.source` | `"jwks"` | yes |  | Keys fetched from a remote JWKS endpoint. |
| `auth.IDP.trustedIssuers[].key.uri` | string (uri) | yes |  | URL of the JWKS endpoint, `http` or `https`. |
| `auth.IDP.trustedIssuers[].key.auth` | `"none"` \| `"serviceAccountToken"` |  | `"none"` | Credential for the JWKS fetch itself. `serviceAccountToken` sends the pod's Kubernetes service account token, for the apiserver JWKS, which is not anonymously readable. |
| `auth.IDP.trustedIssuers[].key.algorithms` | array of `"RS256"` \| `"RS384"` \| `"RS512"` \| `"PS256"` \| `"PS384"` \| `"PS512"` \| `"ES256"` \| `"ES384"` \| `"ES512"` \| `"EdDSA"` \| `"Ed25519"` (at least 1 item) |  | `["RS256"]` | Signature algorithms accepted from this issuer (an allowlist). At least one. |
| `auth.IDP.trustedIssuers[].key.cacheTtlSeconds` | integer (> 0) |  | `300` | How long a fetched key set is reused, in seconds. |
| `auth.IDP.trustedIssuers[].key.refreshCooldownMs` | integer (> 0) |  | `30000` | Minimum time between two key set fetches, in ms, so tokens with an unknown `kid` cannot force a fetch per request. |
| `auth.IDP.trustedIssuers[].key.timeoutMs` | integer (> 0, ≤ 2147483647) |  | `3000` | Time limit for one JWKS fetch, in ms. |

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>auth.IDP</code> — <code>type: "unauthenticated"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `auth.IDP.type` | `"unauthenticated"` | yes |  | No credential is checked: every request is admitted as one principal holding all of `roles`. Meant for testing without an IdP; the boot log warns about it. |
| `auth.IDP.roles` | array of string (non-empty) (at least 1 item) | yes |  | Roles every request is given. At least one. |
| `auth.IDP.defaultSubject` | string (pattern `^[\w.@+-]{1,150}$`) | yes |  | Subject of the principal when no usable `subjectHeader` value arrives. |
| `auth.IDP.subjectHeader` | string (non-empty) |  |  | Header whose value, when present and matching the subject pattern, becomes the subject (e.g. `X-User`). Unverified: a label for logs and attribution, never a basis for access. |
| `auth.IDP.subjectKind` | `"human"` \| `"service"` \| `"device"` |  | `"human"` | Caller class of the principal. |

</blockquote>
</details>

<details>
<summary><code>auth.IDP</code> — <code>type: "local-api-key"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `auth.IDP.type` | `"local-api-key"` | yes |  | Match the bearer token against static per-user keys. A workaround for when there is no IdP. |
| `auth.IDP.users` | map of name → object | yes |  | Callers, keyed by user name. The name is the principal's subject. |

<details>
<summary><code>auth.IDP.users.&lt;name&gt;</code> — Callers, keyed by user name. The name is the principal's subject.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `auth.IDP.users` | map of name → object | yes |  | Callers, keyed by user name. The name is the principal's subject. |
| `auth.IDP.users.<name>.key` | one of (see below) | yes |  | This user's API key. |
| `auth.IDP.users.<name>.roles` | array of string (non-empty) | yes |  | Roles this user holds, the same strings an IdP would put in a token. |
| `auth.IDP.users.<name>.subjectKind` | `"human"` \| `"service"` \| `"device"` |  | `"human"` | Caller class of this user. |

<details>
<summary><code>auth.IDP.users.&lt;name&gt;.key</code>: one of 2</summary>
<blockquote>

Pick the variant with `source`.

<details>
<summary><code>auth.IDP.users.&lt;name&gt;.key</code> — <code>source: "value"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `auth.IDP.users.<name>.key.source` | `"value"` | yes |  | Key carried in the configuration. Set it from a secret, e.g. through an environment variable. |
| `auth.IDP.users.<name>.key.value` | string (non-empty) | yes |  | The key itself. |

</blockquote>
</details>

<details>
<summary><code>auth.IDP.users.&lt;name&gt;.key</code> — <code>source: "file"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `auth.IDP.users.<name>.key.source` | `"file"` | yes |  | Key read from a file at boot, e.g. a Docker secret. |
| `auth.IDP.users.<name>.key.path` | string (non-empty) | yes |  | File holding the key. Surrounding whitespace is ignored. A change needs a restart. |

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>
