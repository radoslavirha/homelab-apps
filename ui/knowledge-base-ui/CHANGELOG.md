# knowledge-base-ui

## 0.5.1

### Patch Changes

- [#538](https://github.com/radoslavirha/homelab-apps/pull/538) [`fa74155`](https://github.com/radoslavirha/homelab-apps/commit/fa7415514478dbb778bbac7547a72b67668306b0) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - A failing graph request no longer reloads the page in a tight loop when the knowledge bases request succeeds.

- [#542](https://github.com/radoslavirha/homelab-apps/pull/542) [`4696519`](https://github.com/radoslavirha/homelab-apps/commit/4696519109133226fc349e54d3590b385b34101b) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The link graph drops `include=snippet`: nothing asked for it, and it read the frontmatter `description` key. An unknown `include` is `400`.

## 0.5.0

### Minor Changes

- [#533](https://github.com/radoslavirha/homelab-apps/pull/533) [`c0ac96e`](https://github.com/radoslavirha/homelab-apps/commit/c0ac96e688ebe9bc4310b55f1bed061ce96a3564) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The document preview draws mermaid diagrams, with zoom for wide ones and links that follow the preview's rules.

## 0.4.1

### Patch Changes

- [#530](https://github.com/radoslavirha/homelab-apps/pull/530) [`bac6713`](https://github.com/radoslavirha/homelab-apps/commit/bac6713acbd747bc11fa914f9a218325432ee53e) Thanks [@radoslavirha](https://github.com/radoslavirha)! - An external link to github.com offers **Open on GitHub**, like a document does; other links keep **Open link**.

## 0.4.0

### Minor Changes

- [#524](https://github.com/radoslavirha/homelab-apps/pull/524) [`2e3439a`](https://github.com/radoslavirha/homelab-apps/commit/2e3439a305e020417a04d2c3fc224bf2b14075fe) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Add the API proxy for deployments with no IdP, a workaround: with `API_UPSTREAM` and `API_KEY_FILE` set, nginx proxies `<base path>/api/` to knowledge-base-api, `GET` only, and adds the key of one tech user. Anyone who can open the UI reads as that user. Without them the image behaves as before.

- [#528](https://github.com/radoslavirha/homelab-apps/pull/528) [`88bd4b9`](https://github.com/radoslavirha/homelab-apps/commit/88bd4b9aa736fa029a497a35ae569ee6e69b38d0) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The graph can show the URLs documents link to, as hollow nodes with a side panel to open them: "Show external links", off by default. Needs a `knowledge-base-api` with `include=external`.

### Patch Changes

- [#523](https://github.com/radoslavirha/homelab-apps/pull/523) [`258e4d7`](https://github.com/radoslavirha/homelab-apps/commit/258e4d74f4608b1c09c8f373fd08628a15ea84cb) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Preview opens for a document the neighbourhood shows but the page's whole-graph snapshot predates.

## 0.3.0

### Minor Changes

- [#516](https://github.com/radoslavirha/homelab-apps/pull/516) [`0485f57`](https://github.com/radoslavirha/homelab-apps/commit/0485f57478e2c0b72936347c8181a384b58e0e61) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Search documents by title or path in the link graph, and list dead links with a way to the document to fix.

## 0.2.1

### Patch Changes

- [#514](https://github.com/radoslavirha/homelab-apps/pull/514) [`dc14dba`](https://github.com/radoslavirha/homelab-apps/commit/dc14dba7d5873ce7a16e87714a55085c2e8a5d8c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Show the direction of links with arrows, set the labels apart from the values in the node details, and colour documents with a muted tint per knowledge base, named in a legend, with one blue for the hovered and selected nodes.

## 0.2.0

### Minor Changes

- [#512](https://github.com/radoslavirha/homelab-apps/pull/512) [`10d88c5`](https://github.com/radoslavirha/homelab-apps/commit/10d88c582726b5b89ae45da3a9b0fabbab2697c7) Thanks [@radoslavirha](https://github.com/radoslavirha)! - First release: the link graph of the knowledge bases, with filters, a neighbourhood view and opening a document in OpenKnowledge or on GitHub.

### Patch Changes

- Updated dependencies [[`10d88c5`](https://github.com/radoslavirha/homelab-apps/commit/10d88c582726b5b89ae45da3a9b0fabbab2697c7)]:
  - @radoslavirha/ui-auth@0.3.0
