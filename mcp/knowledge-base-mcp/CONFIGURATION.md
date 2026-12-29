# knowledge-base-mcp — configuration

<!-- Generated from the configuration schema. Do not edit by hand. -->

The service reads one JSON document (the `config` library: `config/<NODE_ENV>.json`; in a cluster, the mounted ConfigMap). It is validated at boot, and an invalid document stops the service. Keys not listed here are ignored.

**Required** means the key must be present whenever its parent is. A key with a default may be left out.

## Sections

| Section | Required | Description |
| --- | --- | --- |
| [`server`](#server) | yes | Ts.ED server settings. Keys other than httpPort are passed to the Ts.ED server configuration unchanged. |
| [`errorDetails`](#errordetails) |  | Put the message and the stack of an error into the answer. When false, an unexpected error answers only with the name and the message of its HTTP status, and an HTTP exception answers without its stack. |
| [`serviceName`](#servicename) |  | Service name. Defaults to the name in package.json. |
| [`publicURL`](#publicurl) | yes | Public base URL of the app: scheme, host and the route prefix, no endpoint path — e.g. `https://mcp.example.com/kb` deployed, `http://localhost:4004` locally. An endpoint's resource identifier is this plus its `path`. |
| [`externalApis`](#externalapis) | yes | APIs this server calls — base URL, auth, resilience and logging per API. |
| [`mcpServers`](#mcpservers) | yes | The MCP endpoints this app mounts, one per entry, each serving one knowledge base. At least one entry; `name` and `path` unique. |
| [`health`](#health) |  | Health endpoint configuration. |
| [`logger`](#logger) |  | Logger configuration. |
| [`otel`](#otel) |  | OpenTelemetry configuration. |

## Minimal example

Only the required keys, with placeholder values. Everything else falls back to its default.

```json
{
  "server": {
    "httpPort": 0
  },
  "publicURL": "https://example.com",
  "externalApis": {
    "KNOWLEDGE_BASE_API": {
      "baseURL": "https://example.com"
    }
  },
  "mcpServers": [
    {
      "path": "<string>",
      "kb": "<string>",
      "name": "<string>",
      "title": "<string>",
      "auth": {
        "issuer": "https://example.com",
        "audience": "<string>",
        "key": {
          "source": "value",
          "value": "<string>"
        },
        "roles": {
          "READER": [
            "<string>"
          ],
          "EDITOR": [
            "<string>"
          ]
        }
      }
    }
  ]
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

Public base URL of the app: scheme, host and the route prefix, no endpoint path — e.g. `https://mcp.example.com/kb` deployed, `http://localhost:4004` locally. An endpoint's resource identifier is this plus its `path`.

Required.

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `publicURL` | string (uri) | yes |  | Public base URL of the app: scheme, host and the route prefix, no endpoint path — e.g. `https://mcp.example.com/kb` deployed, `http://localhost:4004` locally. An endpoint's resource identifier is this plus its `path`. |

## externalApis

APIs this server calls — base URL, auth, resilience and logging per API.

Required.

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API` | object | yes |  | One external API: base URL, auth, resilience and outbound logging. |

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API</code> — One external API: base URL, auth, resilience and outbound logging.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API` | object | yes |  | One external API: base URL, auth, resilience and outbound logging. |
| `externalApis.KNOWLEDGE_BASE_API.baseURL` | string (uri) | yes |  | Base URL every request path is resolved against. |
| `externalApis.KNOWLEDGE_BASE_API.auth` | one of (see below) |  |  | How requests to this API are authenticated. Pick the variant with `strategy`; without `strategy` no credential is produced. |
| `externalApis.KNOWLEDGE_BASE_API.resilience` | object |  |  | Timeout, retry and circuit breaker for requests to this API. Omit to send requests without them. |
| `externalApis.KNOWLEDGE_BASE_API.retriableStatusCodes` | array of integer |  | `[500,502,503,504]` | HTTP statuses counted as transient failures, for retry and for the circuit breaker. |
| `externalApis.KNOWLEDGE_BASE_API.logging` | object |  | `{"enabled":true,"headers":{"enabled":false,"redactPaths":[]},"query":{"enabled":false,"redactPaths":[]},"request":{"enabled":false,"redactPaths":[]},"response":{"enabled":false,"redactPaths":[]},"stack":false}` | Outbound request logging. Metadata only by default; each payload section is opt-in and redacted before it reaches the logger. |

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth</code>: one of 5</summary>
<blockquote>

Pick the variant with `strategy`.

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth</code> — <code>strategy: "kubernetes-service-account"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.strategy` | `"kubernetes-service-account"` | yes |  | Send the pod's Kubernetes service account token. The file is read on every request, so kubelet rotation is picked up. |
| `externalApis.KNOWLEDGE_BASE_API.auth.tokenPath` | string |  | `"/var/run/secrets/kubernetes.io/serviceaccount/token"` | Path of the projected service account token file. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport` | object |  | `{"headers":[{"name":"Authorization","credential":"value","prefix":"Bearer "}]}` | Where the token goes. The credential is named `value`. Default: `Authorization: Bearer <token>`. |

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.transport</code> — Where the token goes. The credential is named <code>value</code>. Default: <code>Authorization: Bearer &lt;token&gt;</code>.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport` | object |  | `{"headers":[{"name":"Authorization","credential":"value","prefix":"Bearer "}]}` | Where the token goes. The credential is named `value`. Default: `Authorization: Bearer <token>`. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.headers` | array of one of (see below) |  |  | Headers to send. Each entry carries either a fixed `value` or a `credential`. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams` | array of one of (see below) |  |  | Query parameters to send. Each entry carries either a fixed `value` or a `credential`. |

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[]</code>: one of 2</summary>
<blockquote>

Give exactly one of the shapes below.

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[]</code> — with <code>credential</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[].credential` | string (non-empty) | yes |  | Name of a credential the auth strategy produces: `value`, or for `token-exchange` an `as` name from `tokenExtractor`. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[].prefix` | string |  |  | Text put before the credential, e.g. `Bearer `. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[].suffix` | string |  |  | Text put after the credential. |

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[]</code> — with <code>value</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[]</code>: one of 2</summary>
<blockquote>

Give exactly one of the shapes below.

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[]</code> — with <code>credential</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[].credential` | string (non-empty) | yes |  | Name of a credential the auth strategy produces: `value`, or for `token-exchange` an `as` name from `tokenExtractor`. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[].prefix` | string |  |  | Text put before the credential, e.g. `Bearer `. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[].suffix` | string |  |  | Text put after the credential. |

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[]</code> — with <code>value</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth</code> — <code>strategy: "token-exchange"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.strategy` | `"token-exchange"` | yes |  | Fetch a token from a token endpoint and cache it; a 401 from the upstream drops the cache and the next request fetches a new one. |
| `externalApis.KNOWLEDGE_BASE_API.auth.request` | object | yes |  | The token request. |
| `externalApis.KNOWLEDGE_BASE_API.auth.tokenExtractor` | one of (see below) | yes |  | Which fields of the token response become credentials. A string is shorthand for one field stored as `value`; a list names each field and the credential name it is stored as. |
| `externalApis.KNOWLEDGE_BASE_API.auth.expiresIn` | string |  |  | Dot-notation path of the token lifetime in seconds in the token response (e.g. `expires_in`). Unset: the token is cached until the upstream answers 401. |
| `externalApis.KNOWLEDGE_BASE_API.auth.expiryMargin` | number (≥ 0) |  |  | Seconds before expiry at which a new token is fetched. Default 30. Used only with `expiresIn`. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport` | object | yes |  | Where the extracted credentials go. |

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.tokenExtractor</code>: one of 2</summary>
<blockquote>

Give exactly one of the shapes below.

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.tokenExtractor</code> — variant 1</summary>
<blockquote>

Type: string

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.tokenExtractor</code> — variant 2</summary>
<blockquote>

Type: array of object

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.tokenExtractor[].field` | string | yes |  | Dot-notation path of a string in the token response (e.g. `access_token`, `data.token`). |
| `externalApis.KNOWLEDGE_BASE_API.auth.tokenExtractor[].as` | string | yes |  | Credential name a transport entry refers to in its `credential`. |

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.request</code> — The token request.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.request` | object | yes |  | The token request. |
| `externalApis.KNOWLEDGE_BASE_API.auth.request.method` | `"GET"` \| `"POST"` \| `"PUT"` \| `"PATCH"` |  | `"POST"` | HTTP method of the token request. |
| `externalApis.KNOWLEDGE_BASE_API.auth.request.url` | string (uri) | yes |  | URL of the token endpoint. |
| `externalApis.KNOWLEDGE_BASE_API.auth.request.headers` | array of object |  |  | Fixed headers sent with the token request. |
| `externalApis.KNOWLEDGE_BASE_API.auth.request.queryParams` | array of object |  |  | Fixed query parameters sent with the token request. |
| `externalApis.KNOWLEDGE_BASE_API.auth.request.body` | object |  |  | Request body of the token request, sent as given. |

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.request.headers[]</code> — Fixed headers sent with the token request.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.request.headers` | array of object |  |  | Fixed headers sent with the token request. |
| `externalApis.KNOWLEDGE_BASE_API.auth.request.headers[].name` | string | yes |  | Header or query parameter name. |
| `externalApis.KNOWLEDGE_BASE_API.auth.request.headers[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.request.queryParams[]</code> — Fixed query parameters sent with the token request.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.request.queryParams` | array of object |  |  | Fixed query parameters sent with the token request. |
| `externalApis.KNOWLEDGE_BASE_API.auth.request.queryParams[].name` | string | yes |  | Header or query parameter name. |
| `externalApis.KNOWLEDGE_BASE_API.auth.request.queryParams[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.transport</code> — Where the extracted credentials go.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport` | object | yes |  | Where the extracted credentials go. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.headers` | array of one of (see below) |  |  | Headers to send. Each entry carries either a fixed `value` or a `credential`. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams` | array of one of (see below) |  |  | Query parameters to send. Each entry carries either a fixed `value` or a `credential`. |

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[]</code>: one of 2</summary>
<blockquote>

Give exactly one of the shapes below.

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[]</code> — with <code>credential</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[].credential` | string (non-empty) | yes |  | Name of a credential the auth strategy produces: `value`, or for `token-exchange` an `as` name from `tokenExtractor`. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[].prefix` | string |  |  | Text put before the credential, e.g. `Bearer `. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[].suffix` | string |  |  | Text put after the credential. |

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[]</code> — with <code>value</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[]</code>: one of 2</summary>
<blockquote>

Give exactly one of the shapes below.

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[]</code> — with <code>credential</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[].credential` | string (non-empty) | yes |  | Name of a credential the auth strategy produces: `value`, or for `token-exchange` an `as` name from `tokenExtractor`. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[].prefix` | string |  |  | Text put before the credential, e.g. `Bearer `. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[].suffix` | string |  |  | Text put after the credential. |

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[]</code> — with <code>value</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth</code> — <code>strategy: "jwt-self-signed"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.strategy` | `"jwt-self-signed"` | yes |  | Sign a JWT locally and send it. The token is reused until shortly before it expires. |
| `externalApis.KNOWLEDGE_BASE_API.auth.key` | one of (see below) | yes |  | Signing key. |
| `externalApis.KNOWLEDGE_BASE_API.auth.algorithm` | `"RS256"` \| `"ES256"` \| `"HS256"` |  | `"RS256"` | Signing algorithm. |
| `externalApis.KNOWLEDGE_BASE_API.auth.claims` | object |  |  | Claims of the signed token. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport` | object |  | `{"headers":[{"name":"Authorization","credential":"value","prefix":"Bearer "}]}` | Where the token goes. The credential is named `value`. Default: `Authorization: Bearer <token>`. |

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.key</code>: one of 2</summary>
<blockquote>

Pick the variant with `source`.

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.key</code> — <code>source: "file"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.key.source` | `"file"` | yes |  | Key read from a file when a token is signed. |
| `externalApis.KNOWLEDGE_BASE_API.auth.key.path` | string | yes |  | Path of the key file. |

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.key</code> — <code>source: "value"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.key.source` | `"value"` | yes |  | Key carried in the configuration itself. |
| `externalApis.KNOWLEDGE_BASE_API.auth.key.value` | string | yes |  | The key: an HMAC secret for HS256, otherwise a PEM-encoded PKCS#8 private key. |

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.claims</code> — Claims of the signed token.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.claims` | object |  |  | Claims of the signed token. |
| `externalApis.KNOWLEDGE_BASE_API.auth.claims.iss` | string |  |  | `iss` claim. Omitted from the token when unset. |
| `externalApis.KNOWLEDGE_BASE_API.auth.claims.sub` | string |  |  | `sub` claim. Omitted from the token when unset. |
| `externalApis.KNOWLEDGE_BASE_API.auth.claims.aud` | string \| array of string |  |  | `aud` claim, one audience or a list. Omitted from the token when unset. |
| `externalApis.KNOWLEDGE_BASE_API.auth.claims.exp` | integer (> 0) |  | `3600` | Token lifetime in seconds. `iat` is always set. |
| `externalApis.KNOWLEDGE_BASE_API.auth.claims.additionalClaims` | object |  |  | Further claims added to the payload as given. |

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.transport</code> — Where the token goes. The credential is named <code>value</code>. Default: <code>Authorization: Bearer &lt;token&gt;</code>.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport` | object |  | `{"headers":[{"name":"Authorization","credential":"value","prefix":"Bearer "}]}` | Where the token goes. The credential is named `value`. Default: `Authorization: Bearer <token>`. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.headers` | array of one of (see below) |  |  | Headers to send. Each entry carries either a fixed `value` or a `credential`. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams` | array of one of (see below) |  |  | Query parameters to send. Each entry carries either a fixed `value` or a `credential`. |

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[]</code>: one of 2</summary>
<blockquote>

Give exactly one of the shapes below.

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[]</code> — with <code>credential</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[].credential` | string (non-empty) | yes |  | Name of a credential the auth strategy produces: `value`, or for `token-exchange` an `as` name from `tokenExtractor`. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[].prefix` | string |  |  | Text put before the credential, e.g. `Bearer `. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[].suffix` | string |  |  | Text put after the credential. |

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[]</code> — with <code>value</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[]</code>: one of 2</summary>
<blockquote>

Give exactly one of the shapes below.

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[]</code> — with <code>credential</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[].credential` | string (non-empty) | yes |  | Name of a credential the auth strategy produces: `value`, or for `token-exchange` an `as` name from `tokenExtractor`. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[].prefix` | string |  |  | Text put before the credential, e.g. `Bearer `. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[].suffix` | string |  |  | Text put after the credential. |

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[]</code> — with <code>value</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth</code> — <code>strategy: "api-key"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.strategy` | `"api-key"` | yes |  | Send a static key. A workaround for an upstream with no IdP to issue tokens. |
| `externalApis.KNOWLEDGE_BASE_API.auth.key` | one of (see below) | yes |  | The static key. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport` | object |  | `{"headers":[{"name":"Authorization","credential":"value","prefix":"Bearer "}]}` | Where the key goes. The credential is named `value`. Default: `Authorization: Bearer <key>`. |

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.key</code>: one of 2</summary>
<blockquote>

Pick the variant with `source`.

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.key</code> — <code>source: "file"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.key.source` | `"file"` | yes |  | Key read from a file, e.g. a Docker secret. Read on every request, so a changed file is picked up. |
| `externalApis.KNOWLEDGE_BASE_API.auth.key.path` | string (non-empty) | yes |  | Path of the key file. |

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.key</code> — <code>source: "value"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.key.source` | `"value"` | yes |  | Key carried in the configuration itself, e.g. set from an environment variable. |
| `externalApis.KNOWLEDGE_BASE_API.auth.key.value` | string (non-empty) | yes |  | The key. |

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.transport</code> — Where the key goes. The credential is named <code>value</code>. Default: <code>Authorization: Bearer &lt;key&gt;</code>.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport` | object |  | `{"headers":[{"name":"Authorization","credential":"value","prefix":"Bearer "}]}` | Where the key goes. The credential is named `value`. Default: `Authorization: Bearer <key>`. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.headers` | array of one of (see below) |  |  | Headers to send. Each entry carries either a fixed `value` or a `credential`. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams` | array of one of (see below) |  |  | Query parameters to send. Each entry carries either a fixed `value` or a `credential`. |

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[]</code>: one of 2</summary>
<blockquote>

Give exactly one of the shapes below.

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[]</code> — with <code>credential</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[].credential` | string (non-empty) | yes |  | Name of a credential the auth strategy produces: `value`, or for `token-exchange` an `as` name from `tokenExtractor`. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[].prefix` | string |  |  | Text put before the credential, e.g. `Bearer `. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[].suffix` | string |  |  | Text put after the credential. |

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[]</code> — with <code>value</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[]</code>: one of 2</summary>
<blockquote>

Give exactly one of the shapes below.

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[]</code> — with <code>credential</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[].credential` | string (non-empty) | yes |  | Name of a credential the auth strategy produces: `value`, or for `token-exchange` an `as` name from `tokenExtractor`. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[].prefix` | string |  |  | Text put before the credential, e.g. `Bearer `. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[].suffix` | string |  |  | Text put after the credential. |

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[]</code> — with <code>value</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth</code> — <code>strategy: "none"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.strategy` | `"none"` |  |  | No credential is produced. Fixed headers or query parameters may still be sent through `transport`. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport` | object |  |  | Fixed headers and query parameters, e.g. an API key. |

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.transport</code> — Fixed headers and query parameters, e.g. an API key.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport` | object |  |  | Fixed headers and query parameters, e.g. an API key. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.headers` | array of object |  |  | Fixed headers to send. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams` | array of object |  |  | Fixed query parameters to send. |

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[]</code> — Fixed headers to send.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.headers` | array of object |  |  | Fixed headers to send. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.headers[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[]</code> — Fixed query parameters to send.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams` | array of object |  |  | Fixed query parameters to send. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[].name` | string (non-empty) | yes |  | Header or query parameter name. |
| `externalApis.KNOWLEDGE_BASE_API.auth.transport.queryParams[].value` | string | yes |  | Fixed value sent as is. |

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.resilience</code> — Timeout, retry and circuit breaker for requests to this API. Omit to send requests without them.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.resilience` | object |  |  | Timeout, retry and circuit breaker for requests to this API. Omit to send requests without them. |
| `externalApis.KNOWLEDGE_BASE_API.resilience.timeout` | object |  |  | Per-attempt timeout. Omit to disable. |
| `externalApis.KNOWLEDGE_BASE_API.resilience.retry` | object |  |  | Retry policy. Omit to disable. Retries wrap the circuit breaker and the timeout, so each attempt gets its own timeout. |
| `externalApis.KNOWLEDGE_BASE_API.resilience.circuitBreaker` | object |  |  | Sampling circuit breaker. Omit to disable; `{}` enables it with the defaults. |

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.resilience.timeout</code> — Per-attempt timeout. Omit to disable.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.resilience.timeout` | object |  |  | Per-attempt timeout. Omit to disable. |
| `externalApis.KNOWLEDGE_BASE_API.resilience.timeout.ms` | integer (≥ 1, ≤ 2147483647) |  | `5000` | Time limit for one attempt, in ms. When it runs out the attempt is aborted through its AbortSignal and rejects. |

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.resilience.retry</code> — Retry policy. Omit to disable. Retries wrap the circuit breaker and the timeout, so each attempt gets its own timeout.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.resilience.retry` | object |  |  | Retry policy. Omit to disable. Retries wrap the circuit breaker and the timeout, so each attempt gets its own timeout. |
| `externalApis.KNOWLEDGE_BASE_API.resilience.retry.count` | integer (≥ 0) |  | `0` | Additional attempts after the first one. `0` disables retry. |
| `externalApis.KNOWLEDGE_BASE_API.resilience.retry.backoffMs` | integer (≥ 0, ≤ 2147483647) |  | `250` | Constant delay between attempts, in ms. |

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.resilience.circuitBreaker</code> — Sampling circuit breaker. Omit to disable; <code>{}</code> enables it with the defaults.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.resilience.circuitBreaker` | object |  |  | Sampling circuit breaker. Omit to disable; `{}` enables it with the defaults. |
| `externalApis.KNOWLEDGE_BASE_API.resilience.circuitBreaker.halfOpenAfterMs` | integer (≥ 0) |  | `10000` | How long the circuit stays open, in ms, before one trial call is let through (half-open). |
| `externalApis.KNOWLEDGE_BASE_API.resilience.circuitBreaker.threshold` | number (> 0, < 1) |  | `0.5` | Error ratio over the sampling window above which the circuit opens. |
| `externalApis.KNOWLEDGE_BASE_API.resilience.circuitBreaker.samplingDurationMs` | integer (≥ 1) |  | `10000` | Length of the trailing window the error ratio is measured over, in ms. |
| `externalApis.KNOWLEDGE_BASE_API.resilience.circuitBreaker.minimumThroughput` | integer (≥ 1) |  | `5` | Calls per second the window must average before the circuit may open at all. Ignored when `minimumCalls` is set. |
| `externalApis.KNOWLEDGE_BASE_API.resilience.circuitBreaker.minimumCalls` | integer (≥ 1) |  |  | Calls the window must hold before the circuit may open at all; replaces `minimumThroughput`. For a dependency called less than once per second. An old call leaves the window only as newer calls push it out, so with rare calls the window reaches back further than `samplingDurationMs`. |

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.logging</code> — Outbound request logging. Metadata only by default; each payload section is opt-in and redacted before it reaches the logger.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.logging` | object |  | `{"enabled":true,"headers":{"enabled":false,"redactPaths":[]},"query":{"enabled":false,"redactPaths":[]},"request":{"enabled":false,"redactPaths":[]},"response":{"enabled":false,"redactPaths":[]},"stack":false}` | Outbound request logging. Metadata only by default; each payload section is opt-in and redacted before it reaches the logger. |
| `externalApis.KNOWLEDGE_BASE_API.logging.headers` | object |  |  | Request headers. The names of the transport headers the auth config sends are always added to `redactPaths`. |
| `externalApis.KNOWLEDGE_BASE_API.logging.query` | object |  |  | Query parameters, also those written into the path. The names of the transport query parameters the auth config sends are always added to `redactPaths`. |
| `externalApis.KNOWLEDGE_BASE_API.logging.request` | object |  |  | Request body. |
| `externalApis.KNOWLEDGE_BASE_API.logging.response` | object |  |  | Response body. |
| `externalApis.KNOWLEDGE_BASE_API.logging.enabled` | boolean |  | `true` | Log outbound requests. `false` turns the logging off entirely. |
| `externalApis.KNOWLEDGE_BASE_API.logging.stack` | boolean |  | `false` | Include the error stack when a request fails. |

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.logging.headers</code> — Request headers. The names of the transport headers the auth config sends are always added to <code>redactPaths</code>.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.logging.headers` | object |  |  | Request headers. The names of the transport headers the auth config sends are always added to `redactPaths`. |
| `externalApis.KNOWLEDGE_BASE_API.logging.headers.enabled` | boolean |  | `false` | Log this section. Off unless switched on. |
| `externalApis.KNOWLEDGE_BASE_API.logging.headers.redactPaths` | array of string (non-empty) |  | `["authorization","Authorization","cookie","Cookie","[\"set-cookie\"]","[\"proxy-authorization\"]","[\"x-api-key\"]"]` | Selectors of the values to censor before logging: `token` (root key), `user.password` (nested path), `items.*.token` (wildcard), `["x-api-key"]` (bracket form, required for a name with a hyphen). |

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.logging.query</code> — Query parameters, also those written into the path. The names of the transport query parameters the auth config sends are always added to <code>redactPaths</code>.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.logging.query` | object |  |  | Query parameters, also those written into the path. The names of the transport query parameters the auth config sends are always added to `redactPaths`. |
| `externalApis.KNOWLEDGE_BASE_API.logging.query.enabled` | boolean |  | `false` | Log this section. Off unless switched on. |
| `externalApis.KNOWLEDGE_BASE_API.logging.query.redactPaths` | array of string (non-empty) |  | `[]` | Selectors of the values to censor before logging: `token` (root key), `user.password` (nested path), `items.*.token` (wildcard), `["x-api-key"]` (bracket form, required for a name with a hyphen). |

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.logging.request</code> — Request body.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.logging.request` | object |  |  | Request body. |
| `externalApis.KNOWLEDGE_BASE_API.logging.request.enabled` | boolean |  | `false` | Log this section. Off unless switched on. |
| `externalApis.KNOWLEDGE_BASE_API.logging.request.redactPaths` | array of string (non-empty) |  | `[]` | Selectors of the values to censor before logging: `token` (root key), `user.password` (nested path), `items.*.token` (wildcard), `["x-api-key"]` (bracket form, required for a name with a hyphen). |

</blockquote>
</details>

<details>
<summary><code>externalApis.KNOWLEDGE_BASE_API.logging.response</code> — Response body.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `externalApis.KNOWLEDGE_BASE_API.logging.response` | object |  |  | Response body. |
| `externalApis.KNOWLEDGE_BASE_API.logging.response.enabled` | boolean |  | `false` | Log this section. Off unless switched on. |
| `externalApis.KNOWLEDGE_BASE_API.logging.response.redactPaths` | array of string (non-empty) |  | `[]` | Selectors of the values to censor before logging: `token` (root key), `user.password` (nested path), `items.*.token` (wildcard), `["x-api-key"]` (bracket form, required for a name with a hyphen). |

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

## mcpServers

The MCP endpoints this app mounts, one per entry, each serving one knowledge base. At least one entry; `name` and `path` unique.

Required.

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `mcpServers` | array of object (at least 1 item) | yes |  | The MCP endpoints this app mounts, one per entry, each serving one knowledge base. At least one entry; `name` and `path` unique. |

<details>
<summary><code>mcpServers[]</code> — The MCP endpoints this app mounts, one per entry, each serving one knowledge base. At least one entry; <code>name</code> and <code>path</code> unique.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `mcpServers` | array of object (at least 1 item) | yes |  | The MCP endpoints this app mounts, one per entry, each serving one knowledge base. At least one entry; `name` and `path` unique. |
| `mcpServers[].path` | string (starts_with, pattern `^\/.*`) | yes |  | Mount path of the endpoint in the app, e.g. `/my-kb`. The public URL adds the route prefix (`/kb`), which the ingress strips before the request arrives. |
| `mcpServers[].kb` | string (non-empty) | yes |  | The knowledge base this endpoint serves: its id in knowledge-base-api, e.g. `my-kb`. The endpoint is its knowledge base; a caller never chooses one. |
| `mcpServers[].name` | string (non-empty) | yes |  | Machine name clients see in `serverInfo.name`. Also identifies the endpoint in logs, refusals and auth, so it is unique across `mcpServers`. |
| `mcpServers[].title` | string (non-empty) | yes |  | Human-readable name clients show. |
| `mcpServers[].description` | string (non-empty) |  |  | What the server is for. Defaults to the package description. |
| `mcpServers[].instructions` | string (non-empty) |  |  | The MCP server `instructions` clients hand their agent: how to use this knowledge base. Defaults to `DEFAULT_INSTRUCTIONS` — search first, call `conventions` before writing or preparing files. |
| `mcpServers[].auth` | one of (see below) | yes |  | Who may call the endpoint, by `type`: `oauth` (the default when `type` is absent) or `unauthenticated`. Required: an endpoint is never open by omission. |
| `mcpServers[].search` | object |  |  | How the endpoint searches: limits, embedding model, RRF weights and places kept for chosen documents. Absent: `DEFAULT_SEARCH_CONFIG`. A second endpoint on the same `kb` with other settings is how an alternative is tried side by side. |

<details>
<summary><code>mcpServers[].auth</code>: one of 3</summary>
<blockquote>

Pick the variant with `type`.

<details>
<summary><code>mcpServers[].auth</code> — <code>type: "oauth"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `mcpServers[].auth.type` | `"oauth"` |  | `"oauth"` | `oauth`, the default. |
| `mcpServers[].auth.issuer` | string (uri) | yes |  | The authorization server clients log in at: the shared client registration's Authentik issuer, e.g. `https://auth.example.com/application/o/<client>/`. Advertised in the Protected Resource Metadata, and the only `iss` a token may carry — compared exactly, trailing slash included. |
| `mcpServers[].auth.audience` | string (non-empty) | yes |  | The `aud` a token must carry: the endpoint's Authentik application for this environment, e.g. `knowledge-base-<kb>-<cluster>-<namespace>`. |
| `mcpServers[].auth.key` | one of (see below) | yes |  | Where the signing keys come from: the issuer's JWKS (`source: jwks`), or an inline key in tests. |
| `mcpServers[].auth.roles` | object | yes |  | The endpoint's IdP roles for each level, one string or a list, e.g. `{ READER: knowledge-base-<kb>.reader, EDITOR: [knowledge-base-<kb>.editor, knowledge-base-api.editor] }`. A token holding none of them is refused with 403; each tool then requires its own level. |
| `mcpServers[].auth.scopes` | array of string (non-empty) |  | `["openid","profile","email","roles"]` | Scopes advertised in the metadata and in the 401 challenge, which is what a client asks Authentik for. |

<details>
<summary><code>mcpServers[].auth.key</code>: one of 2</summary>
<blockquote>

Pick the variant with `source`.

<details>
<summary><code>mcpServers[].auth.key</code> — <code>source: "value"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `mcpServers[].auth.key.source` | `"value"` | yes |  | Inline key, carried in the configuration itself. |
| `mcpServers[].auth.key.algorithm` | `"HS256"` \| `"HS384"` \| `"HS512"` \| `"RS256"` \| `"RS384"` \| `"RS512"` \| `"PS256"` \| `"PS384"` \| `"PS512"` \| `"ES256"` \| `"ES384"` \| `"ES512"` \| `"EdDSA"` \| `"Ed25519"` |  | `"HS256"` | Algorithm this key is for, and the only one accepted from this issuer. The `alg` in the token header is never trusted on its own. |
| `mcpServers[].auth.key.value` | string (non-empty) | yes |  | For `HS*`: the shared secret. Otherwise: a PEM-encoded public key that fits `algorithm`, starting with `-----BEGIN PUBLIC KEY-----`. |

</blockquote>
</details>

<details>
<summary><code>mcpServers[].auth.key</code> — <code>source: "jwks"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `mcpServers[].auth.key.source` | `"jwks"` | yes |  | Keys fetched from a remote JWKS endpoint. |
| `mcpServers[].auth.key.uri` | string (uri) | yes |  | URL of the JWKS endpoint, `http` or `https`. |
| `mcpServers[].auth.key.auth` | `"none"` \| `"serviceAccountToken"` |  | `"none"` | Credential for the JWKS fetch itself. `serviceAccountToken` sends the pod's Kubernetes service account token, for the apiserver JWKS, which is not anonymously readable. |
| `mcpServers[].auth.key.algorithms` | array of `"RS256"` \| `"RS384"` \| `"RS512"` \| `"PS256"` \| `"PS384"` \| `"PS512"` \| `"ES256"` \| `"ES384"` \| `"ES512"` \| `"EdDSA"` \| `"Ed25519"` (at least 1 item) |  | `["RS256"]` | Signature algorithms accepted from this issuer (an allowlist). At least one. |
| `mcpServers[].auth.key.cacheTtlSeconds` | integer (> 0) |  | `300` | How long a fetched key set is reused, in seconds. |
| `mcpServers[].auth.key.refreshCooldownMs` | integer (> 0) |  | `30000` | Minimum time between two key set fetches, in ms, so tokens with an unknown `kid` cannot force a fetch per request. |
| `mcpServers[].auth.key.timeoutMs` | integer (> 0, ≤ 2147483647) |  | `3000` | Time limit for one JWKS fetch, in ms. |

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>mcpServers[].auth.roles</code> — The endpoint's IdP roles for each level, one string or a list, e.g. <code>{ READER: knowledge-base-&lt;kb&gt;.reader, EDITOR: [knowledge-base-&lt;kb&gt;.editor, knowledge-base-api.editor] }</code>. A token holding none of them is refused with 403; each tool then requires its own level.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `mcpServers[].auth.roles` | object | yes |  | The endpoint's IdP roles for each level, one string or a list, e.g. `{ READER: knowledge-base-<kb>.reader, EDITOR: [knowledge-base-<kb>.editor, knowledge-base-api.editor] }`. A token holding none of them is refused with 403; each tool then requires its own level. |
| `mcpServers[].auth.roles.READER` | array of string (non-empty) (at least 1 item) | yes |  | IdP role, or list of roles, that grants the `READER` level: the `search`, `read` and `conventions` tools. |
| `mcpServers[].auth.roles.EDITOR` | array of string (non-empty) (at least 1 item) | yes |  | IdP role, or list of roles, that grants the `EDITOR` level: the `write` and `delete` tools. |

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>mcpServers[].auth</code> — <code>type: "unauthenticated"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `mcpServers[].auth.defaultSubject` | string (pattern `^[\w.@+-]{1,150}$`) | yes |  | Subject of the principal when no usable `subjectHeader` value arrives. |
| `mcpServers[].auth.subjectHeader` | string (non-empty) |  |  | Header whose value, when present and matching the subject pattern, becomes the subject (e.g. `X-User`). Unverified: a label for logs and attribution, never a basis for access. |
| `mcpServers[].auth.subjectKind` | `"human"` \| `"service"` \| `"device"` |  | `"human"` | Caller class of the principal. |
| `mcpServers[].auth.type` | `"unauthenticated"` | yes |  | `unauthenticated`: no sign-in. Trusted networks only. |
| `mcpServers[].auth.roles` | object |  |  | The role each level maps to, as with `oauth`; every request holds all of them, so tools keep their per-level checks. Optional: absent grants every level. Leave out `EDITOR` for a read-only endpoint. |

<details>
<summary><code>mcpServers[].auth.roles</code> — The role each level maps to, as with <code>oauth</code>; every request holds all of them, so tools keep their per-level checks. Optional: absent grants every level. Leave out <code>EDITOR</code> for a read-only endpoint.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `mcpServers[].auth.roles` | object |  |  | The role each level maps to, as with `oauth`; every request holds all of them, so tools keep their per-level checks. Optional: absent grants every level. Leave out `EDITOR` for a read-only endpoint. |
| `mcpServers[].auth.roles.READER` | array of string (non-empty) (at least 1 item) |  |  | IdP role, or list of roles, that grants the `READER` level: the `search`, `read` and `conventions` tools. |
| `mcpServers[].auth.roles.EDITOR` | array of string (non-empty) (at least 1 item) |  |  | IdP role, or list of roles, that grants the `EDITOR` level: the `write` and `delete` tools. |

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>mcpServers[].auth</code> — <code>type: "local-api-key"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `mcpServers[].auth.users` | map of name → object | yes |  | Callers, keyed by user name. The name is the principal's subject. |
| `mcpServers[].auth.type` | `"local-api-key"` | yes |  | `local-api-key`: `Authorization: Bearer <key>` against `users`. A workaround for when there is no IdP. |
| `mcpServers[].auth.roles` | object | yes |  | The endpoint's roles for each level, one string or a list, as with `oauth`. A user holding none of them is refused with 403; each tool then requires its own level. |

<details>
<summary><code>mcpServers[].auth.users.&lt;name&gt;</code> — Callers, keyed by user name. The name is the principal's subject.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `mcpServers[].auth.users` | map of name → object | yes |  | Callers, keyed by user name. The name is the principal's subject. |
| `mcpServers[].auth.users.<name>.key` | one of (see below) | yes |  | This user's API key. |
| `mcpServers[].auth.users.<name>.roles` | array of string (non-empty) | yes |  | Roles this user holds, the same strings an IdP would put in a token. |
| `mcpServers[].auth.users.<name>.subjectKind` | `"human"` \| `"service"` \| `"device"` |  | `"human"` | Caller class of this user. |

<details>
<summary><code>mcpServers[].auth.users.&lt;name&gt;.key</code>: one of 2</summary>
<blockquote>

Pick the variant with `source`.

<details>
<summary><code>mcpServers[].auth.users.&lt;name&gt;.key</code> — <code>source: "value"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `mcpServers[].auth.users.<name>.key.source` | `"value"` | yes |  | Key carried in the configuration. Set it from a secret, e.g. through an environment variable. |
| `mcpServers[].auth.users.<name>.key.value` | string (non-empty) | yes |  | The key itself. |

</blockquote>
</details>

<details>
<summary><code>mcpServers[].auth.users.&lt;name&gt;.key</code> — <code>source: "file"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `mcpServers[].auth.users.<name>.key.source` | `"file"` | yes |  | Key read from a file at boot, e.g. a Docker secret. |
| `mcpServers[].auth.users.<name>.key.path` | string (non-empty) | yes |  | File holding the key. Surrounding whitespace is ignored. A change needs a restart. |

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>mcpServers[].auth.roles</code> — The endpoint's roles for each level, one string or a list, as with <code>oauth</code>. A user holding none of them is refused with 403; each tool then requires its own level.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `mcpServers[].auth.roles` | object | yes |  | The endpoint's roles for each level, one string or a list, as with `oauth`. A user holding none of them is refused with 403; each tool then requires its own level. |
| `mcpServers[].auth.roles.READER` | array of string (non-empty) (at least 1 item) | yes |  | IdP role, or list of roles, that grants the `READER` level: the `search`, `read` and `conventions` tools. |
| `mcpServers[].auth.roles.EDITOR` | array of string (non-empty) (at least 1 item) | yes |  | IdP role, or list of roles, that grants the `EDITOR` level: the `write` and `delete` tools. |

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

<details>
<summary><code>mcpServers[].search</code> — How the endpoint searches: limits, embedding model, RRF weights and places kept for chosen documents. Absent: <code>DEFAULT_SEARCH_CONFIG</code>. A second endpoint on the same <code>kb</code> with other settings is how an alternative is tried side by side.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `mcpServers[].search` | object |  |  | How the endpoint searches: limits, embedding model, RRF weights and places kept for chosen documents. Absent: `DEFAULT_SEARCH_CONFIG`. A second endpoint on the same `kb` with other settings is how an alternative is tried side by side. |
| `mcpServers[].search.defaultLimit` | integer (≥ 1, ≤ 50) |  | `8` | Hits returned when the agent gives no `limit`. |
| `mcpServers[].search.maxLimit` | integer (≥ 1, ≤ 50) |  | `50` | The most hits an agent gets: a larger `limit` is lowered to this. At most 50, the API's own cap. |
| `mcpServers[].search.model` | string (non-empty) |  |  | Embedding model that answers the vector leg. Unset: the knowledge base's first configured model. |
| `mcpServers[].search.weights` | object |  | `{}` | RRF weights, always sent: they override the API's configured weights. |
| `mcpServers[].search.reserved` | object |  |  | Places kept for chosen documents next to the hits. A search without a `filter` then also returns `reserved`: the best documents this `filter` matches that are not among the hits. It costs a second search. Absent: hits only. |

<details>
<summary><code>mcpServers[].search.weights</code> — RRF weights, always sent: they override the API's configured weights.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `mcpServers[].search.weights` | object |  | `{}` | RRF weights, always sent: they override the API's configured weights. |
| `mcpServers[].search.weights.vector` | number (≥ 0, ≤ 10) |  | `1` | RRF weight of the vector leg (0–10). |
| `mcpServers[].search.weights.fullText` | number (≥ 0, ≤ 10) |  | `0` | RRF weight of the full-text leg (0–10). |

</blockquote>
</details>

<details>
<summary><code>mcpServers[].search.reserved</code> — Places kept for chosen documents next to the hits. A search without a <code>filter</code> then also returns <code>reserved</code>: the best documents this <code>filter</code> matches that are not among the hits. It costs a second search. Absent: hits only.</summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `mcpServers[].search.reserved` | object |  |  | Places kept for chosen documents next to the hits. A search without a `filter` then also returns `reserved`: the best documents this `filter` matches that are not among the hits. It costs a second search. Absent: hits only. |
| `mcpServers[].search.reserved.filter` | string | yes |  | Which documents get the places: `key:value` pairs separated by commas, as the `filter` of the `search` tool. A repeated key means "or", different keys "and". Checked at start. |
| `mcpServers[].search.reserved.limit` | integer (≥ 1, ≤ 10) | yes |  | How many documents at most, one section each. |

</blockquote>
</details>

</blockquote>
</details>

</blockquote>
</details>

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
