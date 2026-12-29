---
type: component
component: knowledge-base-ui
description: "Web UI that draws the graph of links between the documents of the knowledge bases knowledge-base-api serves, can show the external URLs they link to, finds documents by title or path, lists dead links, previews a document with its mermaid diagrams, and opens it in OpenKnowledge."
tags: [ui, knowledge-base, mermaid, openknowledge, github, auth, authentik]
---

# knowledge-base-ui

How the knowledge-base apps, their callers and their stores connect: [diagram](../../docs/KNOWLEDGE.md#who-talks-to-whom).

Web UI that draws the graph of links between the documents of the knowledge bases `knowledge-base-api`
serves, previews a document and opens it in OpenKnowledge. It only reads, and a user sees what the API lets them read.

The graph holds every readable knowledge base, or the neighbourhood of one node. The side panel and the
hover tooltip of a node list its scalar `metadata.*` and `computed.*` fields. A knowledge base the user may not read is one grey node, which can be
hidden; a link to a document that does not exist is marked missing.

The knowledge base filter is always there. **+ Filter** adds one on a field of the documents: the UI asks
`GET /documents/facets` for the keys of `metadata` (frontmatter) and `computed`, and offers each key that
lists its values (a key with too many values is not offered, nor is an empty or blank value). Each filter in use is a pill that opens its
values and has a button to remove it. A filter without a value lets everything through and is not kept. Several values of one filter mean
any of them, several filters mean all of them. The picks are sent to the API as `filter` parameters, which returns only the matching documents, so a
link to a filtered-out document is gone. **Display**, beside the dead links, switches what else is drawn: knowledge bases without
access, and external links.

The filters and the display switches are kept in two places:

- **The page's address,** so a copied link opens the same view: `kb`, `<source>.<key>` once per value,
  `hidden=off`, `external=on`. What the reader of the link is not offered is ignored.
- **The browser,** which remembers the last ones changed there. They are restored when the address has none;
  opening a link does not replace them.

**Show external links** (in **Display**, off at first) adds one hollow node for each URL the drawn documents link to.
It is labelled `<repo>/<last segment>` on GitHub (`<repo>@<sha7>` for a commit),
`<host>/<last segment>` elsewhere, and with the URL itself when it is not a web address. Its side panel
has the full URL, how many documents link to it, and a button (a new tab) for `http(s)`, `//…` and
`mailto:` URLs: **Open on GitHub** for a github.com address, **Open link** for every other. The search
and the dead links list cover documents only.

The graph stays fitted to its canvas while its nodes move into place, after a filter change too. Zooming, or pressing on the
canvas, stops that until the nodes have settled; then the graph is fitted once more. The buttons in its corner zoom out, zoom
in and bring everything drawn back into view (**Fit**). Zooming out ends at half the scale the graph fits at, or at its
natural size if that is smaller, so that a filtered graph cannot shrink out of sight.

The search box finds documents by title or path among the nodes the filters leave drawn: every word
has to be in one of the two, and title matches come first. Matches are ringed and the other nodes
dimmed; picking one selects it and zooms the graph to it. Enter picks the match the arrow keys are on, else the first.

**Dead links** lists every link that leads to a missing target as source → target, with the API's
reason (`missing`, `unknown-kb`, `outside-mirror`), filterable by the source's knowledge base. The
list covers the loaded graph: with a facet picked, only the links of the documents the API returns. A click on a row selects the source and opens
its side panel, clearing the filters and the neighbourhood view if they hide it, so the link can be
fixed by hand in the document.

A click on a node only selects it and shows it in the side panel. A document's panel has a preview:
the whole document rendered as markdown (GFM), without its frontmatter and raw HTML, in a dialog closed
by its X, Escape or a press beside it. A link in it to another document the graph has opens that document in the preview, whose arrows go back
and forward through the documents opened this way, an
`http(s)` link opens a new tab, `#…` scrolls to the heading, and any other link is plain text. Nothing opens in OpenKnowledge until a link in the panel is used. The links need a
knowledge base whose `source` is `GIT`: its `git` block gives the web URL, branch and content root,
and the document id is the file's path in the repository. A document of any other source, a missing
document and a hidden knowledge base get no link, and no local folder can be set for them.

In the preview, a `mermaid` fence is drawn as a diagram, laid out with dagre, in the theme the
reader chose in the header's menu. Mermaid is loaded when a document first has one, and runs at its `strict` security level. A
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

Deployed to production only. Its host, base path and API URL are the deployment's configuration.

## Sign-in

OIDC with PKCE through the Authentik client in `auth.clientId`; no refresh token, the session renews
silently. The client can be limited to a group in Authentik. The token is addressed to
`knowledge-base-api` and carries the person's knowledge base roles (`knowledge-base-<kb>.reader`, …):
the graph holds the documents of the knowledge bases they may read, and every other one is a single
grey node. Logging out ends on Authentik's own page.

## API Dependencies

| API | Config key | Operations |
|-----|------------|------------|
| `knowledge-base-api` | `apiBaseURL` (runtime config) | `GET /knowledge-bases`, `GET /documents/facets`, `GET /documents/graph` (`include=metadata,computed,external`, `around`, `depth`, `filter`), `GET /documents` (`id`, `kb`) |

## Runtime Config

Every key of `config.json`: [CONFIGURATION.md](./CONFIGURATION.md). The file is served to the browser and
nothing in it is secret. A deployment mounts it from a ConfigMap; `pnpm dev` serves `public/config.json`, a copy of
`public/config.example.json` that is not in git.

## Local Development

```bash
cp -n public/config.example.json public/config.json   # once
pnpm dev
```

`pnpm dev` serves the UI on port 5175 with `public/config.json`, which calls the API same-origin at
`/api`. Vite proxies `/api` to `http://localhost:4003` (a local `knowledge-base-api`), stripping the
prefix. Set `KB_API_PROXY_TARGET` to proxy to another instance instead, e.g.
`KB_API_PROXY_TARGET=https://kb-api.example.test pnpm dev`. The proxy sends the target's host name
and verifies its TLS certificate.
