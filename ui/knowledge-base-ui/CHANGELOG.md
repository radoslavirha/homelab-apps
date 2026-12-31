# knowledge-base-ui

## 0.9.5

### Patch Changes

- [#697](https://github.com/radoslavirha/homelab-apps/pull/697) [`c547bd4`](https://github.com/radoslavirha/homelab-apps/commit/c547bd4d98ce4400ccf5dafd7a7c84bebb2a042e) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The shared packages come from GitHub Packages instead of this repository, without a change in behaviour.

## 0.9.4

### Patch Changes

- [#689](https://github.com/radoslavirha/homelab-apps/pull/689) [`6d1736b`](https://github.com/radoslavirha/homelab-apps/commit/6d1736b556971c85e85b0b65abff53936541cf60) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `useApiStatus` counts how often the API came back (`recoveryCount`) and can be switched off with `enabled`, for an app where nobody is signed in. `ApiStatusProvider` with `useReportApiOutcome` and `useApiRecoveryCount`, and `RuntimeConfigProvider` with `useRuntimeConfig`, come from the package. After signing out, the QR manager shows no status of the last session and asks its API nothing.

- [#689](https://github.com/radoslavirha/homelab-apps/pull/689) [`6d1736b`](https://github.com/radoslavirha/homelab-apps/commit/6d1736b556971c85e85b0b65abff53936541cf60) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The packages of the browser apps work from another repository. `ui-runtime`, `ui-auth` and `ui-kit` compile with `erasableSyntaxOnly`, `exactOptionalPropertyTypes` and without the types of Vite, and their archives hold no specs. `nginx-runtime` has the hook that takes the slash off the end of `NGINX_BASE_PATH`, and its hooks stay executable in the archive. The texts for a missing `config.json` name no particular deployment.

- [#689](https://github.com/radoslavirha/homelab-apps/pull/689) [`6d1736b`](https://github.com/radoslavirha/homelab-apps/commit/6d1736b556971c85e85b0b65abff53936541cf60) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Signing in and renewing the session keep the page: the part after `#` comes back, Back still leads to the page before, and `/callback` leaves a signed-in user signed in. A page can have `code` or `error` in its own address, and a token can live longer than 24 days. `AuthCallback` has no `client` prop, it uses the client of the `AuthProvider` around it, and the callback route is the path of `redirectUri`. After the login the user lands only on a page of the app's own site. `roles` holds only the strings of a list, as in the APIs.

- [#689](https://github.com/radoslavirha/homelab-apps/pull/689) [`6d1736b`](https://github.com/radoslavirha/homelab-apps/commit/6d1736b556971c85e85b0b65abff53936541cf60) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The status banner and the error page say what is wrong. A `403` has its own status `forbidden` and tells the user that the permission is missing. The banner no longer says "retrying", and it stays away when the browser comes back online after the API has recovered. A web page instead of `config.json` has the reason `web-page` and its own advice, `not-json` is a file that is cut off or has a syntax error. `httpUrl()` refuses a user name and a password in the address, `absolutePath()` refuses `//` and `/\` at the start. A schema that throws counts as an invalid configuration.
- Updated dependencies [[`6d1736b`](https://github.com/radoslavirha/homelab-apps/commit/6d1736b556971c85e85b0b65abff53936541cf60), [`6d1736b`](https://github.com/radoslavirha/homelab-apps/commit/6d1736b556971c85e85b0b65abff53936541cf60), [`6d1736b`](https://github.com/radoslavirha/homelab-apps/commit/6d1736b556971c85e85b0b65abff53936541cf60), [`6d1736b`](https://github.com/radoslavirha/homelab-apps/commit/6d1736b556971c85e85b0b65abff53936541cf60)]:
  - @radoslavirha/ui-runtime@0.5.0
  - @radoslavirha/ui-auth@0.5.0
  - @radoslavirha/ui-kit@1.3.0

## 0.9.3

### Patch Changes

- [#675](https://github.com/radoslavirha/homelab-apps/pull/675) [`22c6c77`](https://github.com/radoslavirha/homelab-apps/commit/22c6c77a11c4007b05b8405f7a2816899e9d2fbf) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `RuntimeConfigError.hintFor(error)` says what to do when `config.json` cannot be used, and the app passes it to `ConfigError` as `hint`. `ui-kit` no longer depends on `ui-runtime`. The error page and the API banner look as before.
- Updated dependencies [[`22c6c77`](https://github.com/radoslavirha/homelab-apps/commit/22c6c77a11c4007b05b8405f7a2816899e9d2fbf)]:
  - @radoslavirha/ui-runtime@0.4.0
  - @radoslavirha/ui-kit@1.2.1
  - @radoslavirha/ui-auth@0.4.2

## 0.9.2

### Patch Changes

- [#618](https://github.com/radoslavirha/homelab-apps/pull/618) [`dcf2f27`](https://github.com/radoslavirha/homelab-apps/commit/dcf2f27cf4ea69953824d73450e6ab2e6008ff23) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - An empty or blank facet value is no longer offered or applied, so it cannot lock the graph page with a 400.
- Updated dependencies [[`c916d27`](https://github.com/radoslavirha/homelab-apps/commit/c916d27f246bc17253c9a80573f4f888d39ed2c2)]:
  - @radoslavirha/ui-auth@0.4.1

## 0.9.1

### Patch Changes

- [#605](https://github.com/radoslavirha/homelab-apps/pull/605) [`783474b`](https://github.com/radoslavirha/homelab-apps/commit/783474b8e6463fda465f7878463af6443f14deae) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The graph stays fitted to its canvas while its nodes move into place, so a filter change shows the whole graph at once instead of after a few seconds. Zooming or pressing on the graph meanwhile stops that until they have.

## 0.9.0

### Minor Changes

- [#597](https://github.com/radoslavirha/homelab-apps/pull/597) [`a1616f9`](https://github.com/radoslavirha/homelab-apps/commit/a1616f9e476feda830a056359fafd6c7764f7784) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Sign in with your own API key in a deployment with no IdP: `auth.type: "local-api-key"` in `config.json` shows a sign-in form, tries the key against the API and remembers it in the browser until you log out. It replaces the nginx API proxy, so `API_UPSTREAM` and `API_KEY_FILE` are gone. A deployment that used them points `apiBaseURL` to the API itself before it updates and, when that is another origin, lets the gateway in front of the API answer CORS for `GET` with the `Authorization` header.

- [#602](https://github.com/radoslavirha/homelab-apps/pull/602) [`93a08c4`](https://github.com/radoslavirha/homelab-apps/commit/93a08c406ab011be21bb1ad40cddbf46dd0f4ef8) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A new look on top of Mantine. A cog in the header opens a menu with the theme (System, Light or Dark, remembered by the browser) and, where there is a login, who is signed in and Log out.

### Patch Changes

- [#601](https://github.com/radoslavirha/homelab-apps/pull/601) [`cbfbd90`](https://github.com/radoslavirha/homelab-apps/commit/cbfbd909c537c81058a83a4474a22451b850cd8f) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Sign in and Log out now show an error message when the sign-in service cannot be reached, instead of doing nothing.

- [#597](https://github.com/radoslavirha/homelab-apps/pull/597) [`a1616f9`](https://github.com/radoslavirha/homelab-apps/commit/a1616f9e476feda830a056359fafd6c7764f7784) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The UI runs only its own script files: a `script-src 'self'` policy comes with every answer.
- Updated dependencies [[`cbfbd90`](https://github.com/radoslavirha/homelab-apps/commit/cbfbd909c537c81058a83a4474a22451b850cd8f), [`a1616f9`](https://github.com/radoslavirha/homelab-apps/commit/a1616f9e476feda830a056359fafd6c7764f7784), [`93a08c4`](https://github.com/radoslavirha/homelab-apps/commit/93a08c406ab011be21bb1ad40cddbf46dd0f4ef8)]:
  - @radoslavirha/ui-kit@1.2.0
  - @radoslavirha/ui-auth@0.4.0

## 0.8.1

### Patch Changes

- [#595](https://github.com/radoslavirha/homelab-apps/pull/595) [`81d3e13`](https://github.com/radoslavirha/homelab-apps/commit/81d3e13ad8c8562a559b3c2ade956e47b40ac2a7) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Every answer of the UI images carries `X-Content-Type-Options`, `Referrer-Policy` and a `frame-ancestors` policy. The UIs cannot be shown in a frame.

## 0.8.0

### Minor Changes

- [#584](https://github.com/radoslavirha/homelab-apps/pull/584) [`2e2c312`](https://github.com/radoslavirha/homelab-apps/commit/2e2c3128af90d9c09e68e16977fb0d02d6dd5f9a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The graph has buttons to zoom out, zoom in and bring everything drawn back into view (**Fit**), and zooming out ends at half the scale the graph fits at, or at its natural size if that is smaller, so the nodes cannot shrink out of sight.

### Patch Changes

- [#586](https://github.com/radoslavirha/homelab-apps/pull/586) [`e6f7d8e`](https://github.com/radoslavirha/homelab-apps/commit/e6f7d8e011f4c584be0a0171f849fb6d2ebf9d41) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Build the image on the official `nginx:1.31-alpine` instead of `nginxinc/nginx-unprivileged`, so nginx releases arrive as soon as the official image has them. It still runs as UID 101 on port 8080, so a deployment needs no change.

## 0.7.0

### Minor Changes

- [#581](https://github.com/radoslavirha/homelab-apps/pull/581) [`e140214`](https://github.com/radoslavirha/homelab-apps/commit/e1402147c942e468983206f4180884a766091d0c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Only the knowledge base filter is always shown: **+ Filter** adds a filter on any other field, as a pill that takes several values and can be removed. The filters are kept in the page's address, so a link shares the view, and in the browser, which restores the last ones. The switches for hidden knowledge bases and external links moved into a **Display** menu.

### Patch Changes

- [#571](https://github.com/radoslavirha/homelab-apps/pull/571) [`0f05300`](https://github.com/radoslavirha/homelab-apps/commit/0f053007501d6307c582d737352f67f59a45baf5) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Every key of the UIs' `config.json` is described in the schema, and each UI has a generated `CONFIGURATION.md`. What the schemas accept is unchanged.
- Updated dependencies [[`0f05300`](https://github.com/radoslavirha/homelab-apps/commit/0f053007501d6307c582d737352f67f59a45baf5)]:
  - @radoslavirha/ui-auth@0.3.1

## 0.6.1

### Patch Changes

- [#557](https://github.com/radoslavirha/homelab-apps/pull/557) [`37515c0`](https://github.com/radoslavirha/homelab-apps/commit/37515c0542daba84c3bea92463966ead77b1b76c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies: the latest toolkit-hub packages, Ts.ED 8.53.2, mongoose 9.13.6 (security), OpenTelemetry JS 3.2 / 0.303, axios 1.22.0, jose 6.3.1, mqtt 5.18.1, `@modelcontextprotocol/server` 2.6.0, react-router-dom 7.18.8, vite 8.4.5 and other patch and minor releases. The refreshed lockfile also brings the fixed versions of hono, ws, cross-spawn and glob.

## 0.6.0

### Minor Changes

- [#543](https://github.com/radoslavirha/homelab-apps/pull/543) [`ddb3e41`](https://github.com/radoslavirha/homelab-apps/commit/ddb3e413e590d83c1a716da507092b7e6cdbad49) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The graph filters by any `metadata` or `computed` key of the documents: a dropdown per key that lists its values, built from `GET /documents/facets` and sent to the graph as `filter`. The side panel and the hover tooltip list a node's fields, and the fixed type and area filters are gone.

### Patch Changes

- [#538](https://github.com/radoslavirha/homelab-apps/pull/538) [`fa74155`](https://github.com/radoslavirha/homelab-apps/commit/fa7415514478dbb778bbac7547a72b67668306b0) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - A failing graph request no longer reloads the page in a tight loop when the knowledge bases request succeeds.

- [#547](https://github.com/radoslavirha/homelab-apps/pull/547) [`1e70cc0`](https://github.com/radoslavirha/homelab-apps/commit/1e70cc0c494c664c18cbccdac9603f63c444c2bd) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Picking a facet value that spans several lines sends one filter instead of splitting it in two, so the graph no longer fails with a 400.

- [#548](https://github.com/radoslavirha/homelab-apps/pull/548) [`aa14cb9`](https://github.com/radoslavirha/homelab-apps/commit/aa14cb968e7975dd66320bf22c496541884217e3) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Dead links lists only the links of the documents the picked facet returns, not the whole graph.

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
