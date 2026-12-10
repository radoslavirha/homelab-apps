---
type: component
component: knowledge-base-ui
description: "Web UI for the knowledge bases of knowledge-base-api: loads the graph of links between their documents."
tags: [ui, knowledge-base, auth, authentik]
---

# knowledge-base-ui

Web UI for the knowledge bases `knowledge-base-api` serves, starting with the graph of links between
their documents. It only reads. Today the page shows how many knowledge bases, nodes and links the
graph holds; it does not draw the graph yet.

What a user sees is what `knowledge-base-api` lets them read.

## API Dependencies

| API | Config key | Operations |
|-----|------------|------------|
| `knowledge-base-api` | `apiBaseURL` (runtime config) | `GET /knowledge-bases`, `GET /documents/graph` |

## Runtime Config

Loaded from `/config.json` before React bundle runs. In production: k8s ConfigMap.

| Key | Required | Description |
|-----|----------|-------------|
| `apiBaseURL` | ✓ | Base URL of `knowledge-base-api` |
| `basePath` | — | Public sub-path the app is mounted at. Defaults to `/` |
| `auth.type` | — | `oidc` (default) or `unauthenticated` |
| `auth.issuer` | OIDC | Per-application issuer, **including its trailing slash** |
| `auth.clientId` | OIDC | Authentik application slug |
| `auth.scope` | OIDC | Must include `profile` and `roles` |
| `auth.redirectUri` | OIDC | Absolute callback URL (`<app>/callback`) |
| `auth.postLogoutRedirectUri` | OIDC | Absolute URL returned to after logout |

**The `auth` block is required.** Running without a login has to be said:
`{ "type": "unauthenticated" }`, for an API running its unauthenticated verifier. No request then
carries a token. Nothing in this file is secret.
