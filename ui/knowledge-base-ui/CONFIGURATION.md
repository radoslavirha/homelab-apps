# knowledge-base-ui — configuration

<!-- Generated from the configuration schema. Do not edit by hand. -->

The browser loads `config.json` from the server that serves the app, before the app starts. The
validating container reads the same file with the same schema when the pod starts, and an invalid file
stops the pod there.

Everyone who can open the app can read the file, so it never holds a secret.

## Sections

| Section | Required | Description |
| --- | --- | --- |
| [`apiBaseURL`](#apibaseurl) | yes | Base URL of `knowledge-base-api`, `http` or `https`. Trailing slashes are dropped. |
| [`basePath`](#basepath) |  | Public path the app is served under, starting with `/`: `/` on a host of its own, `/knowledge-base` behind a path prefix. The same value as the `NGINX_BASE_PATH` environment variable of the server. |
| [`auth`](#auth) | yes | How users sign in. Required, so an app without sign-in cannot be deployed by leaving the block out. |

## Minimal example

Only the required keys, with placeholder values. Everything else falls back to its default.

```json
{
  "apiBaseURL": "https://example.com",
  "auth": {
    "issuer": "https://example.com",
    "clientId": "<string>",
    "scope": "<string>",
    "redirectUri": "https://example.com",
    "postLogoutRedirectUri": "https://example.com"
  }
}
```

## apiBaseURL

Base URL of `knowledge-base-api`, `http` or `https`. Trailing slashes are dropped.

Required.

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `apiBaseURL` | string (uri) | yes |  | Base URL of `knowledge-base-api`, `http` or `https`. Trailing slashes are dropped. |

## basePath

Public path the app is served under, starting with `/`: `/` on a host of its own, `/knowledge-base` behind a path prefix. The same value as the `NGINX_BASE_PATH` environment variable of the server.

Optional. Default `"/"`.

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `basePath` | string (starts_with, pattern `^\/.*`) |  | `"/"` | Public path the app is served under, starting with `/`: `/` on a host of its own, `/knowledge-base` behind a path prefix. The same value as the `NGINX_BASE_PATH` environment variable of the server. |

## auth

How users sign in. Required, so an app without sign-in cannot be deployed by leaving the block out.

Required.

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `auth` | one of (see below) | yes |  | How users sign in. Required, so an app without sign-in cannot be deployed by leaving the block out. |

<details>
<summary><code>auth</code>: one of 3</summary>
<blockquote>

Pick the variant with `type`.

<details>
<summary><code>auth</code> — <code>type: "oidc"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `auth.type` | `"oidc"` |  |  | Sign-in through an OIDC identity provider. The default. |
| `auth.issuer` | string (uri) | yes |  | Issuer of this application at the identity provider, with its trailing slash: the token's `iss` is compared with exactly this value. |
| `auth.clientId` | string (non-empty) | yes |  | Client id of this application, a public client. A value with `--` is refused: it means a template variable was empty. |
| `auth.scope` | string | yes |  | Scopes to request, separated by spaces. `roles` and `profile` are required: without `roles` the API denies everything, without `profile` the token's `aud` is a bare string instead of a list. |
| `auth.redirectUri` | string (uri) | yes |  | Absolute URL of the callback route, `<app>/callback`. The identity provider compares it exactly. |
| `auth.postLogoutRedirectUri` | string (uri) | yes |  | Absolute URL the browser returns to after signing out. |

</blockquote>
</details>

<details>
<summary><code>auth</code> — <code>type: "unauthenticated"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `auth.type` | `"unauthenticated"` | yes |  | No sign-in and no token, for an API that runs its verifier of the same name. |

</blockquote>
</details>

<details>
<summary><code>auth</code> — <code>type: "local-api-key"</code></summary>
<blockquote>

| Key | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `auth.type` | `"local-api-key"` | yes |  | Users sign in with their own API key, which the browser remembers until they log out. For an API that runs its verifier of the same name. A workaround for when there is no IdP. |

</blockquote>
</details>

</blockquote>
</details>
