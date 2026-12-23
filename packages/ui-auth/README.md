---
type: component
component: "@radoslavirha/ui-auth"
description: "Login for the browser apps: OIDC authorization-code with PKCE against Authentik, or an explicit unauthenticated mode."
tags: [ui, auth, authentik]
---

# @radoslavirha/ui-auth

Login for the browser apps. `AuthConfigSchema` validates the `auth` block of a UI's `config.json`,
`createAuthClient(config.auth)` builds the client, `AuthProvider` / `useAuth` carry the session and
`AuthCallback` is the callback route.

## Modes

| `auth` block | Behaviour |
|--------------|-----------|
| `issuer`, `clientId`, `scope`, `redirectUri`, `postLogoutRedirectUri`; `type` absent or `"oidc"` | Public client with PKCE. The access token is held in memory only; recovery and renewal are top-level `prompt=none` redirects, never an iframe |
| `{ "type": "unauthenticated" }` | For an API running its verifier of the same name. No IdP, no login, no token |

The `auth` block is required: a config without it fails to parse, so running without a login has to
be said.

## Unauthenticated mode

- `useAuth()` is fixed: `state` is `unauthenticated`, `roles` is empty, there is no `username`,
  `login` and `logout` do nothing and `getAccessToken()` returns `undefined`, so a request built from
  it carries no `Authorization` header.
- An app that gates on the state renders itself for `unauthenticated`, as for `authenticated`, and
  shows no identity controls. `anonymous` is the state that has something to sign in to.
- `createAuthClient` returns an `UnauthenticatedAuthClient` instead of a `UserManager`
  (`AuthClient` is either), and `handleCallback` answers `no-session`.
