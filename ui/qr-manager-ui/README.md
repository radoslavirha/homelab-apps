---
type: component
component: qr-manager-ui
description: "Admin UI for qr-manager-api to create, list, edit and deactivate QR code records and download QR images."
tags: [ui, qr-codes, auth, authentik]
---

# qr-manager-ui

Admin UI for `qr-manager-api`. Create, list, edit, deactivate QR code records and download QR images.

Sign-in is required: an anonymous visitor gets a sign-in page and none of the application. That page is
for usability; what protects the records is `qr-manager-api`, which checks the token on every admin
request.

## API Dependencies

| API | Config key | Operations |
|-----|------------|------------|
| `qr-manager-api` | `apiBaseURL` (runtime config) | Full CRUD on `/qr-codes`, image download |

## Authentication

Authorization code + PKCE against Authentik, as a public client with no secret, via
`@radoslavirha/react-auth`. The access token is held **in memory only** — there is no refresh token, and a
reload re-obtains one with a top-level `prompt=none` redirect.

**No iframe is used anywhere.** Authentik sets `X-Frame-Options: DENY`, so session recovery, renewal
and SSO are all top-level navigations.

**Log out**, in the menu of the cog, ends the **IdP** session: you are signed out of every application behind the
same Authentik, in every environment. There is no logout from this app alone.

## Runtime Config

Every key of `config.json`: [CONFIGURATION.md](./CONFIGURATION.md). The file is served to the browser and
nothing in it is secret; a public client has no secret. A deployment mounts it from a ConfigMap;
`pnpm dev` serves `public/config.json`, a copy of `public/config.example.json` that is not in git.

Template the URLs and the client id per deployment, from the same values as the route the app is served
on. As literals they would send another deployment's users to the wrong application at the identity
provider.

## Local development

```bash
cp -n public/config.example.json public/config.json   # once, then put your issuer in
pnpm dev                                              # http://localhost:5173
```

`public/config.json` signs in through a client that exists for local development only (`qr-manager-local`),
and `http://localhost:5173/callback` is a registered redirect URI there, so local development performs a
real login against the real IdP. No deployed client has a loopback redirect URI: it would let anything
running on a developer's machine complete a login to that deployment.

Before calling any auth change done, verify it in a browser with the **`verifying-auth-in-browser`**
skill. Six bugs in this area passed a green test suite.
