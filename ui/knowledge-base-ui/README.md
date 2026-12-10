---
type: component
component: knowledge-base-ui
description: "Web UI that draws the graph of links between the documents of the knowledge bases knowledge-base-api serves, and opens a document in OpenKnowledge."
tags: [ui, knowledge-base, openknowledge, github, auth, authentik]
---

# knowledge-base-ui

Web UI that draws the graph of links between the documents of the knowledge bases `knowledge-base-api`
serves, and opens a document in OpenKnowledge. It only reads, and a user sees what the API lets them read.

The graph holds every readable knowledge base, or the neighbourhood of one node. It filters by
knowledge base, area and type. A knowledge base the user may not read is one grey node, which can be
hidden; a link to a document that does not exist is marked missing.

A click on a document shows it in the side panel and opens it in OpenKnowledge:

| Link | URL | When |
|------|-----|------|
| Share | `openknowledge://share?url=<GitHub blob URL>` | default |
| Local clone | `openknowledge://open?project=<folder>&doc=<path under the content root, no .md>` | a local folder is saved for the knowledge base (kept per browser) and the file is under its content root |
| GitHub | `<webUrl>/blob/<branch>/<path>` | always offered in the side panel |

## API Dependencies

| API | Config key | Operations |
|-----|------------|------------|
| `knowledge-base-api` | `apiBaseURL` (runtime config) | `GET /knowledge-bases`, `GET /documents/graph` (`include=metadata`, `around`, `depth`) |

## Runtime Config

Loaded from `/config.json` before React bundle runs. In production: k8s ConfigMap.

| Key | Description |
|-----|-------------|
| `apiBaseURL` | Required. Base URL of `knowledge-base-api` |
| `basePath` | Public sub-path the app is mounted at. Defaults to `/` |
| `auth` | Required. An OIDC block, or `{ "type": "unauthenticated" }` for an API running its unauthenticated verifier: no login, and no request carries a token |
| `auth.type` | `oidc` (default) or `unauthenticated` |
| `auth.issuer` | OIDC. Per-application issuer, **including its trailing slash** |
| `auth.clientId` | OIDC. Authentik application slug |
| `auth.scope` | OIDC. Must include `profile` and `roles` |
| `auth.redirectUri` | OIDC. Absolute callback URL (`<app>/callback`) |
| `auth.postLogoutRedirectUri` | OIDC. Absolute URL returned to after logout |

Nothing in this file is secret.
