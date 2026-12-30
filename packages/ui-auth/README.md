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

## Session

- **Never an iframe.** Authentik answers with `X-Frame-Options: DENY`, so `automaticSilentRenew` of
  oidc-client-ts cannot work. A `302` still passes through a frame, so an iframe seems to work until
  Authentik renders a page.
- **Renewal reloads the page,** one minute before the token expires. The address comes back, with the query
  string and the part after `#`, and Back still leads to the page before. Unsaved form state is lost.
- **A token has to live longer than a minute,** the time it is renewed ahead of its end. A shorter one ends
  on the sign-in page. There is no upper limit.
- **An expired token is never sent:** `getAccessToken()` returns `undefined` instead.
- **Two renewals in a row that return an already expired token end on the sign-in page.** The cause is
  a browser clock ahead of the identity provider, and without the limit it would redirect forever.
- **A `401` from an API is `unauthenticated` and a `403` is `forbidden`** in the status model of
  [`@radoslavirha/ui-runtime`](../ui-runtime/README.md), not a healthy backend.
- **`AuthCallback` takes `navigate` as a prop,** because not every UI has a router. The client comes from
  the `AuthProvider` around it.
- **The callback route is the path of `redirectUri`.** The app mounts `AuthCallback` there. A page load
  counts as the way back from the login only with a `state` next to `code` or `error`, so a page of the app
  can use those two names in its own address, but not together with `state`.

## Unauthenticated mode

- `useAuth()` is fixed: `state` is `unauthenticated`, `roles` is empty, there is no `username`,
  `login` and `logout` do nothing and `getAccessToken()` returns `undefined`, so a request built from
  it carries no `Authorization` header.
- An app that gates on the state renders itself for `unauthenticated`, as for `authenticated`, and
  shows no identity controls. `anonymous` is the state that has something to sign in to.
- `createAuthClient` returns an `UnauthenticatedAuthClient` instead of a `UserManager`, and
  `handleCallback` answers `no-session`.
