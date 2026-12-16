---
type: component
component: knowledge-base-ui
description: "Web UI that draws the graph of links between the documents of the knowledge bases knowledge-base-api serves, can show the external URLs they link to, finds documents by title or path, lists dead links, previews a document with its mermaid diagrams, and opens it in OpenKnowledge."
tags: [ui, knowledge-base, mermaid, openknowledge, github, auth, authentik]
---

# knowledge-base-ui

New to the knowledge-base apps? Start with the [overview](../../docs/knowledge-base.md).

Web UI that draws the graph of links between the documents of the knowledge bases `knowledge-base-api`
serves, previews a document and opens it in OpenKnowledge. It only reads, and a user sees what the API lets them read.

The graph holds every readable knowledge base, or the neighbourhood of one node. It filters by
knowledge base and by the documents' fields: the UI asks `GET /documents/facets` for the keys of
`metadata` (frontmatter) and `computed`, and offers a dropdown for each key that lists its values
(a key with too many values has none). A pick is sent to the API as a `filter` parameter, which returns
only the matching documents, so a link to a filtered-out document is gone. The side panel and the
hover tooltip of a node list its scalar `metadata.*` and `computed.*` fields. A knowledge base the user may not read is one grey node, which can be
hidden; a link to a document that does not exist is marked missing.

**Show external links** (off at first) adds one hollow node for each URL the drawn documents link to.
It is labelled `<repo>/<last segment>` on GitHub (`<repo>@<sha7>` for a commit),
`<host>/<last segment>` elsewhere, and with the URL itself when it is not a web address. Its side panel
has the full URL, how many documents link to it, and a button (a new tab) for `http(s)`, `//…` and
`mailto:` URLs: **Open on GitHub** for a github.com address, **Open link** for every other. The search
and the dead links list cover documents only.

The search box finds documents by title or path among the nodes the filters leave drawn: every word
has to be in one of the two, and title matches come first. Matches are ringed and the other nodes
dimmed; picking one (or Enter, for the first) selects it and zooms the graph to it.

**Dead links** lists every link that leads to a missing target as source → target, with the API's
reason (`missing`, `unknown-kb`, `outside-mirror`), filterable by the source's knowledge base. The
list covers the loaded graph: with a facet picked, only the links of the documents the API returns. A click on a row selects the source and opens
its side panel, clearing the filters and the neighbourhood view if they hide it, so the link can be
fixed by hand in the document.

A click on a node only selects it and shows it in the side panel. A document's panel has a preview:
the whole document rendered as markdown (GFM), without its frontmatter and raw HTML, in a dialog closed
by its X or Escape. A link in it to another document the graph has opens that document in the preview, whose arrows go back
and forward through the documents opened this way, an
`http(s)` link opens a new tab, `#…` scrolls to the heading, and any other link is plain text. Nothing opens in OpenKnowledge until a link in the panel is used. The links need a
knowledge base whose `source` is `GIT`: its `git` block gives the web URL, branch and content root,
and the document id is the file's path in the repository. A document of any other source, a missing
document and a hidden knowledge base get no link, and no local folder can be set for them.

In the preview, a `mermaid` fence is drawn as a diagram, laid out with dagre, in the system's light or
dark theme. Mermaid is loaded when a document first has one, and runs at its `strict` security level. A
diagram wider than the column is fitted to it and gets zoom buttons, up to twice its natural size. One
that cannot be drawn shows mermaid's message and its source. A link in a diagram (`click … href`)
follows the same rules as a link in the text, except a `kb:` link, which mermaid removes. Diagrams need
a browser mermaid 12 supports (Safari 17.4 or newer).

| Link | URL | When |
|------|-----|------|
| Share | `openknowledge://share?url=<GitHub blob URL>` | default |
| Local clone | `openknowledge://open?project=<folder>&doc=<docId under git.contentRoot, no .md>` | a local folder is saved for the knowledge base (kept per browser) and the file is under its content root |
| GitHub | `<git.webUrl>/blob/<git.branch>/<docId>` | always offered in the side panel |

The knowledge base repository declares the content root (`.ok/config.yml` `content.dir`, or `kb.yaml`
`contentRoot`); knowledge-base-api's `knowledgeBases[].git.contentRoot` is the fallback, and the
repository's value wins.

## Production

Deployed to production on server1 only, at `https://apps.server1.homelab.irha.cz/knowledge-base/`
(LAN only), calling `https://api.server1.homelab.irha.cz/kb/knowledge-base`.

## Sign-in

OIDC with PKCE through the Authentik client `knowledge-base-ui`; no refresh token, the session renews
silently. Only members of the group `knowledge-base-ui-user` may use the UI. The token is addressed to
`knowledge-base-api` and carries the person's knowledge base roles (`knowledge-base-<kb>.reader`, …):
the graph holds the documents of the knowledge bases they may read, and every other one is a single
grey node. Logging out ends on Authentik's own page.

## API keys (a workaround)

**Use an IdP where there is one.** The sign-in above is the intended setup. This is for a deployment with no IdP,
whose `knowledge-base-api` runs with [API keys](../../apis/knowledge-base-api/README.md#api-keys-a-workaround). The
UI then has no sign-in and no user of its own: the image's nginx calls the API as one tech user and adds its key,
so the browser never gets it.

**Anyone who can open the UI reads as that user.** Give it reader roles only, and limit who can reach the UI.

| Env var | Description |
|---------|-------------|
| `API_UPSTREAM` | Base URL of `knowledge-base-api` as the UI's container reaches it, e.g. `http://knowledge-base-api:4003` |
| `API_KEY_FILE` | File holding the tech user's key, e.g. `/run/secrets/kb_ui`. It must be readable by UID 101, which nginx runs as |

With both set, nginx proxies `<NGINX_BASE_PATH>/api/` to `API_UPSTREAM`: the prefix is stripped, only `GET` (and
`HEAD`) passes, and `Authorization: Bearer <key>` replaces whatever the browser sent. With neither set there is no
proxy. With only one set, or a missing or empty key file, the container does not start.

`config.json` then points at the UI's own origin and has no login. For a UI at `http://localhost:8080`:

```json
{
    "apiBaseURL": "http://localhost:8080/api",
    "basePath": "/",
    "auth": { "type": "unauthenticated" }
}
```

- The key is read at start: restart the container after changing it. Surrounding whitespace is ignored.
- The key is written into nginx's configuration, so it must not contain `$`, `"` or `\`
  (`openssl rand -base64 32` produces none), and `nginx -T` prints it.
- The host name in `API_UPSTREAM` is resolved at start: nginx does not start if it does not resolve, and needs a
  restart if the address changes.
- An `https` upstream must present a certificate that a public CA signed.

## API Dependencies

| API | Config key | Operations |
|-----|------------|------------|
| `knowledge-base-api` | `apiBaseURL` (runtime config) | `GET /knowledge-bases`, `GET /documents/facets`, `GET /documents/graph` (`include=metadata,computed,external`, `around`, `depth`, `filter`), `GET /documents` (`id`, `kb`) |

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

## Local Development

`pnpm dev` serves the UI on port 5175 with `public/config.json`, which calls the API same-origin at
`/api`. Vite proxies `/api` to `http://localhost:4003` (a local `knowledge-base-api`), stripping the
prefix. Set `KB_API_PROXY_TARGET` to proxy to another instance instead, e.g.
`KB_API_PROXY_TARGET=https://kb-api.example.test pnpm dev`. The proxy sends the target's host name
and verifies its TLS certificate.
