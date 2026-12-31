# qr-manager-ui

## 0.14.4

### Patch Changes

- [#697](https://github.com/radoslavirha/homelab-apps/pull/697) [`c547bd4`](https://github.com/radoslavirha/homelab-apps/commit/c547bd4d98ce4400ccf5dafd7a7c84bebb2a042e) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The shared packages come from GitHub Packages instead of this repository, without a change in behaviour.

## 0.14.3

### Patch Changes

- [#689](https://github.com/radoslavirha/homelab-apps/pull/689) [`6d1736b`](https://github.com/radoslavirha/homelab-apps/commit/6d1736b556971c85e85b0b65abff53936541cf60) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `useApiStatus` counts how often the API came back (`recoveryCount`) and can be switched off with `enabled`, for an app where nobody is signed in. `ApiStatusProvider` with `useReportApiOutcome` and `useApiRecoveryCount`, and `RuntimeConfigProvider` with `useRuntimeConfig`, come from the package. After signing out, the QR manager shows no status of the last session and asks its API nothing.

- [#689](https://github.com/radoslavirha/homelab-apps/pull/689) [`6d1736b`](https://github.com/radoslavirha/homelab-apps/commit/6d1736b556971c85e85b0b65abff53936541cf60) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The packages of the browser apps work from another repository. `ui-runtime`, `ui-auth` and `ui-kit` compile with `erasableSyntaxOnly`, `exactOptionalPropertyTypes` and without the types of Vite, and their archives hold no specs. `nginx-runtime` has the hook that takes the slash off the end of `NGINX_BASE_PATH`, and its hooks stay executable in the archive. The texts for a missing `config.json` name no particular deployment.

- [#689](https://github.com/radoslavirha/homelab-apps/pull/689) [`6d1736b`](https://github.com/radoslavirha/homelab-apps/commit/6d1736b556971c85e85b0b65abff53936541cf60) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Signing in and renewing the session keep the page: the part after `#` comes back, Back still leads to the page before, and `/callback` leaves a signed-in user signed in. A page can have `code` or `error` in its own address, and a token can live longer than 24 days. `AuthCallback` has no `client` prop, it uses the client of the `AuthProvider` around it, and the callback route is the path of `redirectUri`. After the login the user lands only on a page of the app's own site. `roles` holds only the strings of a list, as in the APIs.

- [#689](https://github.com/radoslavirha/homelab-apps/pull/689) [`6d1736b`](https://github.com/radoslavirha/homelab-apps/commit/6d1736b556971c85e85b0b65abff53936541cf60) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The status banner and the error page say what is wrong. A `403` has its own status `forbidden` and tells the user that the permission is missing. The banner no longer says "retrying", and it stays away when the browser comes back online after the API has recovered. A web page instead of `config.json` has the reason `web-page` and its own advice, `not-json` is a file that is cut off or has a syntax error. `httpUrl()` refuses a user name and a password in the address, `absolutePath()` refuses `//` and `/\` at the start. A schema that throws counts as an invalid configuration.
- Updated dependencies [[`6d1736b`](https://github.com/radoslavirha/homelab-apps/commit/6d1736b556971c85e85b0b65abff53936541cf60), [`6d1736b`](https://github.com/radoslavirha/homelab-apps/commit/6d1736b556971c85e85b0b65abff53936541cf60), [`6d1736b`](https://github.com/radoslavirha/homelab-apps/commit/6d1736b556971c85e85b0b65abff53936541cf60), [`6d1736b`](https://github.com/radoslavirha/homelab-apps/commit/6d1736b556971c85e85b0b65abff53936541cf60)]:
  - @radoslavirha/ui-runtime@0.5.0
  - @radoslavirha/ui-auth@0.5.0
  - @radoslavirha/ui-kit@1.3.0

## 0.14.2

### Patch Changes

- [#675](https://github.com/radoslavirha/homelab-apps/pull/675) [`22c6c77`](https://github.com/radoslavirha/homelab-apps/commit/22c6c77a11c4007b05b8405f7a2816899e9d2fbf) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `RuntimeConfigError.hintFor(error)` says what to do when `config.json` cannot be used, and the app passes it to `ConfigError` as `hint`. `ui-kit` no longer depends on `ui-runtime`. The error page and the API banner look as before.
- Updated dependencies [[`22c6c77`](https://github.com/radoslavirha/homelab-apps/commit/22c6c77a11c4007b05b8405f7a2816899e9d2fbf)]:
  - @radoslavirha/ui-runtime@0.4.0
  - @radoslavirha/ui-kit@1.2.1
  - @radoslavirha/ui-auth@0.4.2

## 0.14.1

### Patch Changes

- Updated dependencies [[`c916d27`](https://github.com/radoslavirha/homelab-apps/commit/c916d27f246bc17253c9a80573f4f888d39ed2c2)]:
  - @radoslavirha/ui-auth@0.4.1

## 0.14.0

### Minor Changes

- [#602](https://github.com/radoslavirha/homelab-apps/pull/602) [`93a08c4`](https://github.com/radoslavirha/homelab-apps/commit/93a08c406ab011be21bb1ad40cddbf46dd0f4ef8) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A new look on top of Mantine. A cog in the header opens a menu with the theme (System, Light or Dark, remembered by the browser) and, where there is a login, who is signed in and Log out.

### Patch Changes

- [#601](https://github.com/radoslavirha/homelab-apps/pull/601) [`cbfbd90`](https://github.com/radoslavirha/homelab-apps/commit/cbfbd909c537c81058a83a4474a22451b850cd8f) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Sign in and Log out now show an error message when the sign-in service cannot be reached, instead of doing nothing.
- Updated dependencies [[`cbfbd90`](https://github.com/radoslavirha/homelab-apps/commit/cbfbd909c537c81058a83a4474a22451b850cd8f), [`a1616f9`](https://github.com/radoslavirha/homelab-apps/commit/a1616f9e476feda830a056359fafd6c7764f7784), [`93a08c4`](https://github.com/radoslavirha/homelab-apps/commit/93a08c406ab011be21bb1ad40cddbf46dd0f4ef8)]:
  - @radoslavirha/ui-kit@1.2.0
  - @radoslavirha/ui-auth@0.4.0

## 0.13.16

### Patch Changes

- [#595](https://github.com/radoslavirha/homelab-apps/pull/595) [`81d3e13`](https://github.com/radoslavirha/homelab-apps/commit/81d3e13ad8c8562a559b3c2ade956e47b40ac2a7) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Every answer of the UI images carries `X-Content-Type-Options`, `Referrer-Policy` and a `frame-ancestors` policy. The UIs cannot be shown in a frame.

## 0.13.15

### Patch Changes

- [#586](https://github.com/radoslavirha/homelab-apps/pull/586) [`e6f7d8e`](https://github.com/radoslavirha/homelab-apps/commit/e6f7d8e011f4c584be0a0171f849fb6d2ebf9d41) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Build the image on the official `nginx:1.31-alpine` instead of `nginxinc/nginx-unprivileged`, so nginx releases arrive as soon as the official image has them. It still runs as UID 101 on port 8080, so a deployment needs no change.

## 0.13.14

### Patch Changes

- [#571](https://github.com/radoslavirha/homelab-apps/pull/571) [`0f05300`](https://github.com/radoslavirha/homelab-apps/commit/0f053007501d6307c582d737352f67f59a45baf5) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Every key of the UIs' `config.json` is described in the schema, and each UI has a generated `CONFIGURATION.md`. What the schemas accept is unchanged.
- Updated dependencies [[`0f05300`](https://github.com/radoslavirha/homelab-apps/commit/0f053007501d6307c582d737352f67f59a45baf5)]:
  - @radoslavirha/ui-auth@0.3.1

## 0.13.13

### Patch Changes

- [#557](https://github.com/radoslavirha/homelab-apps/pull/557) [`37515c0`](https://github.com/radoslavirha/homelab-apps/commit/37515c0542daba84c3bea92463966ead77b1b76c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies: the latest toolkit-hub packages, Ts.ED 8.53.2, mongoose 9.13.6 (security), OpenTelemetry JS 3.2 / 0.303, axios 1.22.0, jose 6.3.1, mqtt 5.18.1, `@modelcontextprotocol/server` 2.6.0, react-router-dom 7.18.8, vite 8.4.5 and other patch and minor releases. The refreshed lockfile also brings the fixed versions of hono, ws, cross-spawn and glob.

## 0.13.12

### Patch Changes

- [#512](https://github.com/radoslavirha/homelab-apps/pull/512) [`10d88c5`](https://github.com/radoslavirha/homelab-apps/commit/10d88c582726b5b89ae45da3a9b0fabbab2697c7) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Rebuilt with the new `ui-auth`: the `auth` block of its config may also be `{ "type": "unauthenticated" }`.
- Updated dependencies [[`10d88c5`](https://github.com/radoslavirha/homelab-apps/commit/10d88c582726b5b89ae45da3a9b0fabbab2697c7)]:
  - @radoslavirha/ui-auth@0.3.0

## 0.13.11

### Patch Changes

- [`391df4b`](https://github.com/radoslavirha/homelab-apps/commit/391df4bb048c940e4b28d1d649d3e656f6b18696) Thanks [@radoslavirha](https://github.com/radoslavirha)! - READMEs carry YAML frontmatter: `type`, `description`, `tags` and `component`.

## 0.13.10

### Patch Changes

- [#446](https://github.com/radoslavirha/homelab-apps/pull/446) [`3b5d95e`](https://github.com/radoslavirha/homelab-apps/commit/3b5d95e48cb28f2073110a76052932fd42febe84) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies (vite, react-router-dom, vitest and other patch/minor releases).

## 0.13.9

### Patch Changes

- [#432](https://github.com/radoslavirha/homelab-apps/pull/432) [`412f229`](https://github.com/radoslavirha/homelab-apps/commit/412f22991406d306f1b4a6a0ba6050b927c2e5d0) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Reload the list and detail pages when the API recovers after their load failed, instead of leaving the old error on screen.

## 0.13.8

### Patch Changes

- [#349](https://github.com/radoslavirha/homelab-apps/pull/349) [`bf1b83b`](https://github.com/radoslavirha/homelab-apps/commit/bf1b83bfabedf99c4cb19eaaab0ffb0f846a7136) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Redirect slashless URLs to a relative path, so the browser stays on its own scheme and port instead of landing on http://host:8080/.

- [#380](https://github.com/radoslavirha/homelab-apps/pull/380) [`30f0994`](https://github.com/radoslavirha/homelab-apps/commit/30f0994a9ed230684c8260f44dea565d701be89c) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - An unknown path now redirects to the QR code list instead of showing a blank page.

- [#388](https://github.com/radoslavirha/homelab-apps/pull/388) [`04545d6`](https://github.com/radoslavirha/homelab-apps/commit/04545d6a5a819d5016cb9512e34ff2cc4a793a23) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The 404 for a missing hashed asset no longer carries `Cache-Control: immutable, max-age=1y`, so a rollout race can no longer leave the browser with a 404 cached for a year.
- Updated dependencies [[`8610efa`](https://github.com/radoslavirha/homelab-apps/commit/8610efadeef292ba1896c876eda0e489a2d36d5c), [`12cc17b`](https://github.com/radoslavirha/homelab-apps/commit/12cc17bf4dc1a7e751d930fb48bf997e891852d2)]:
  - @radoslavirha/ui-auth@0.2.4

## 0.13.7

### Patch Changes

- Updated dependencies [[`ea42b4a`](https://github.com/radoslavirha/homelab-apps/commit/ea42b4a40b23387f03dbd7907d7e9c7167b84814)]:
  - @radoslavirha/ui-runtime@0.3.3
  - @radoslavirha/ui-auth@0.2.3
  - @radoslavirha/ui-kit@1.1.3

## 0.13.6

### Patch Changes

- [#338](https://github.com/radoslavirha/homelab-apps/pull/338) [`0accb0e`](https://github.com/radoslavirha/homelab-apps/commit/0accb0ec2d569606d179772fa0ae8b0a297cb4ad) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Ship the previous release's changes. That release was tagged, but its run failed before any image was built (`mcp/knowledge-base` had no `deploy.json`), so it was never deployed.

## 0.13.5

### Patch Changes

- [`099d0cd`](https://github.com/radoslavirha/homelab-apps/commit/099d0cd52cbb08f3bc850569b2fd5e6ab9b31f4b) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update packages
- Updated dependencies [[`099d0cd`](https://github.com/radoslavirha/homelab-apps/commit/099d0cd52cbb08f3bc850569b2fd5e6ab9b31f4b)]:
  - @radoslavirha/ui-auth@0.2.2
  - @radoslavirha/ui-kit@1.1.2
  - @radoslavirha/ui-runtime@0.3.2

## 0.13.4

### Patch Changes

- [#299](https://github.com/radoslavirha/homelab-apps/pull/299) [`0842489`](https://github.com/radoslavirha/homelab-apps/commit/0842489fe755b786ba377a42f7d7917be2bf7278) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - A missing hashed asset now returns 404 and index.html is served with no-cache, so a deploy no longer leaves a blank page.

## 0.13.3

### Patch Changes

- [#274](https://github.com/radoslavirha/homelab-apps/pull/274) [`2b96c4f`](https://github.com/radoslavirha/homelab-apps/commit/2b96c4f81fd17ba7b190ae62efc5625a6aa78d92) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Download SVG/PNG links now request `?download=1` so the browser downloads the file instead of navigating to it.

- [#281](https://github.com/radoslavirha/homelab-apps/pull/281) [`b16a766`](https://github.com/radoslavirha/homelab-apps/commit/b16a7669e3bc51388f75b2b2d451775fbd4884d6) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - The "having problems — retrying" banner now really retries, probing the API until it recovers.

## 0.13.2

### Patch Changes

- [#145](https://github.com/radoslavirha/homelab-apps/pull/145) [`758f97f`](https://github.com/radoslavirha/homelab-apps/commit/758f97fa95628837efc8e4db0fad776e09f02202) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The QR code list page shows an error instead of a blank screen when the API returns a 200 response without an items array.

- [#174](https://github.com/radoslavirha/homelab-apps/pull/174) [`0da3877`](https://github.com/radoslavirha/homelab-apps/commit/0da38779081e3e40394cbce6e15182c3e44874bd) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The QR code list no longer shows rows from the previous filter when a filtered request fails.

- [#191](https://github.com/radoslavirha/homelab-apps/pull/191) [`d06a119`](https://github.com/radoslavirha/homelab-apps/commit/d06a119c8b4890dae1e52186fad2fff920213d68) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Unsaved edits on the QR code detail page are no longer lost when the access token is silently renewed.

- [#230](https://github.com/radoslavirha/homelab-apps/pull/230) [`29fe07f`](https://github.com/radoslavirha/homelab-apps/commit/29fe07ff079dab05aa8762c444dc5f97a3ccb9a8) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - The image now serves a working app with its default `NGINX_BASE_PATH=/` (trailing slash is normalised before nginx config is rendered).

- [`824756b`](https://github.com/radoslavirha/homelab-apps/commit/824756b4d472000c8654370be46e29dba41be49c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies
- Updated dependencies [[`b00ffb9`](https://github.com/radoslavirha/homelab-apps/commit/b00ffb98c552cc7aa773556005049b2769fa5f18), [`824756b`](https://github.com/radoslavirha/homelab-apps/commit/824756b4d472000c8654370be46e29dba41be49c)]:
  - @radoslavirha/ui-runtime@0.3.1
  - @radoslavirha/ui-auth@0.2.1
  - @radoslavirha/ui-kit@1.1.1

## 0.13.1

### Patch Changes

- [#113](https://github.com/radoslavirha/iot-miniservers/pull/113) [`462a0e0`](https://github.com/radoslavirha/iot-miniservers/commit/462a0e0a7c91c803b727184c5b7acb698ba15c69) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Listen on IPv6 as well as IPv4
  
  Both nginx images now declare an explicit `listen [::]:<port> default_server;`
  alongside the existing IPv4 listener, in every `nginx.conf` and
  `nginx.conf.template`. Previously nginx only bound `0.0.0.0`, so `localhost`
  and `[::1]` failed inside the container even though the app answered fine on
  the pod's IPv4 address.
  
  Not a production defect today — the kubelet probes the pod IP, which is
  IPv4-only on these clusters — but it made the frontend health-check spec's own
  verification commands fail, and it would break liveness outright if a cluster
  ever becomes dual-stack. The base image's own
  `10-listen-on-ipv6-by-default.sh` cannot fix this: it patches the stock
  `default.conf` before our own template overwrites it via envsubst, so the
  listener has to be declared in our own config.

## 0.13.0

### Minor Changes

- [`836f322`](https://github.com/radoslavirha/iot-miniservers/commit/836f32235fbe936d0e292898190319a046874980) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Serve the UIs from nginx-unprivileged as UID 101 on port 8080
  
  Both images move from `nginx:1.29-alpine`, whose master process starts as root,
  to `nginxinc/nginx-unprivileged:1.29-alpine`. They were the last containers in
  the estate still running as root — the APIs have run as UID 1000 with an
  enforced `runAsNonRoot` since 0.13.0 / 0.25.0 / 0.8.0.
  
  **Breaking for deployment:** nginx now binds 8080, because a non-root process
  cannot bind a port below 1024. The Service `targetPort` in
  `homelab:gitops/helm-values` must move with the image — the two are one change,
  not two. Nothing else moves: the probe path is still `/healthz`, the entrypoint
  pipeline, its config validation and `STOPSIGNAL SIGQUIT` are unchanged, and
  `NGINX_BASE_PATH` still selects the sub-path.

## 0.12.0

### Minor Changes

- [`84a7d27`](https://github.com/radoslavirha/iot-miniservers/commit/84a7d2745a68192c132bd934dae7b869b871fdba) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Slim dockerfiles

## 0.11.0

### Minor Changes

- [#100](https://github.com/radoslavirha/iot-miniservers/pull/100) [`8eff9a3`](https://github.com/radoslavirha/iot-miniservers/commit/8eff9a3fc7c6aea685ad23d70158346f9c1903d6) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Carry the signed-in user's token, and survive its expiry.
  
  All six calls in the QR code client route through one `request()` seam that attaches
  `Authorization: Bearer` from the auth context. The seam exists because headers previously flowed only
  through the JSON helper, which `list()` and `remove()` never called — putting the token there would
  have authenticated four calls of six and left `GET /qr-codes` and `DELETE /qr-codes/:id` anonymous.
  
  The token getter is injected into this one client rather than installed on global `fetch`, and is read
  per request rather than captured, so a client built without a getter stays bare and a changed token is
  picked up without rebuilding anything.
  
  **This is now a security change, which it was not when the seam first landed:** `qr-manager-api`
  verifies the header, so an unauthenticated request no longer returns anything.
  
  The callback route is now `<AuthCallback>` from `@radoslavirha/ui-auth` — this app supplies how it
  navigates, its basename and its home route, and the single-exchange guard and `returnTo` handling come
  from the package. Session renewal, expiry-aware tokens and the `401` banner arrive through the same
  packages.

### Patch Changes

- Updated dependencies [[`8eff9a3`](https://github.com/radoslavirha/iot-miniservers/commit/8eff9a3fc7c6aea685ad23d70158346f9c1903d6)]:
  - @radoslavirha/ui-auth@0.2.0
  - @radoslavirha/ui-runtime@0.3.0
  - @radoslavirha/ui-kit@1.1.0

## 0.10.1

### Patch Changes

- [#97](https://github.com/radoslavirha/iot-miniservers/pull/97) [`5d566d6`](https://github.com/radoslavirha/iot-miniservers/commit/5d566d6934caa9670ae6d7b1c9b8d029e458dfdf) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Fix an infinite redirect loop between the sign-in page and "Signing in…".
  
  Signing in cleared the per-tab marker that says "the IdP has already been asked whether a session
  exists". So when Authentik redirected back with an authorization code, the provider mounted, saw no
  user in memory and no marker, and immediately redirected to `authorize?prompt=none` — **before the
  callback handler could exchange the code**. That bounced back to the callback, and round it went.
  
  The provider now recognises that a page load carrying `code` or `error` IS the return leg of a
  redirect, and stays out of the way while the callback completes. It also honours its own cancellation
  flag before navigating, so the discarded half of a StrictMode double-invoke cannot redirect the page
  out from under the live one.

- [#97](https://github.com/radoslavirha/iot-miniservers/pull/97) [`d467348`](https://github.com/radoslavirha/iot-miniservers/commit/d467348599aec6edcc63a8b79a21efb6d54d5438) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Fix the app hanging on "Loading…" instead of showing the sign-in page.
  
  The provider skips its SSO probe while a callback is in flight and waits for the user-loaded event
  instead. When the callback finds no session that event never arrives, so the provider never settled
  and the app showed a permanent spinner where the sign-in page belongs. The callback now reports that
  outcome, and local development points at `http://localhost:5173/callback`, which is registered on the
  sandbox applications so `pnpm dev` can complete a real login.

## 0.10.0

### Minor Changes

- [#95](https://github.com/radoslavirha/iot-miniservers/pull/95) [`18e0eed`](https://github.com/radoslavirha/iot-miniservers/commit/18e0eed4fc18bebe654d472e27437b2f9e01642c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - One Log out button, and it really logs you out.
  
  There were two — *Log out* and *Sign out everywhere* — because RP-initiated logout ran the provider
  invalidation flow, which deliberately leaves the IdP session alive. *Log out* followed by *Log in*
  signed you straight back in with no prompt, which on a shared browser is not a logout at all, and the
  second button existed to paper over it.
  
  The fix is IdP-side rather than another button: the providers now use the session invalidation flow,
  which runs the logout stage and then honours `post_logout_redirect_uri`. So one button ends the SSO
  session across every application and returns you to the app.
  
  This also removes the last hardcoded IdP hostname from `@radoslavirha/ui-auth` — it now takes
  everything from runtime config, as the rest of the package already did.
  
  Requires the matching `homelab` blueprint change; the flow binding lives there.

## 0.9.0

### Minor Changes

- [#93](https://github.com/radoslavirha/iot-miniservers/pull/93) [`f7c88a9`](https://github.com/radoslavirha/iot-miniservers/commit/f7c88a97f39232fbeef1dd669fd2c71c87fa7982) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Sign-in is now required to see the application, and session renewal no longer uses an iframe.
  
  Two findings from the first run in a real browser, which is what P1.F1 existed to do.
  
  **Authentik sets `X-Frame-Options: DENY` on every response**, so the hidden-iframe silent renew could
  never have worked here. The failure is intermittent by nature — a `302` passes through a frame
  unblocked, so it breaks only where Authentik actually renders a page: the login flow, and the
  *Permission denied* page shown to a user outside the application's group. Recovery and renewal are now
  top-level `prompt=none` redirects. That is also what makes SSO work: signed in at another application,
  the redirect returns a code and no login form is ever shown. `login_required` is treated as "no
  session" rather than an error, so a first-time visitor gets a sign-in page instead of an error screen.
  
  **The application was fully usable while signed out.** Access was supposed to be decided at the IdP,
  but the IdP decides who can obtain a token, not who can open the page, and nothing forced a login.
  An anonymous visitor now gets a sign-in page and none of the admin UI, its navigation included.
  
  This is a usability change, not a security one: the API still verifies nothing, so an unauthenticated
  request continues to return everything until the API-side work lands.
  
  Also rejects a `clientId` containing an empty template segment. The values files are shared across
  clusters, so the client id is rendered per deployment; jinja renders an undefined variable as an empty
  string, which turned a missing variable into a well-formed but unknown client id that reached the IdP
  instead of failing at deploy time.

## 0.8.0

### Minor Changes

- [#91](https://github.com/radoslavirha/iot-miniservers/pull/91) [`f325810`](https://github.com/radoslavirha/iot-miniservers/commit/f3258104a10cf30595429e97bf2ca8673d004131) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Log in through Authentik: the header shows who you are, and the session survives a reload.
  
  Authorization code + PKCE against the per-application issuer, as a public client with no secret. The
  access token is held in memory only — there is no refresh token to store, and a 300-second token in
  `localStorage` would hand an XSS the whole session for nothing. A reload re-obtains one silently with
  `prompt=none` against the IdP's session cookie; every silent request is bounded by a timeout, because
  a user with a valid session but no group membership gets a `200` HTML page that never redirects.
  
  Logout offers two actions on purpose. RP-initiated logout returns to the app with the Authentik
  session still alive, so *Log out* followed by *Log in* would sign you straight back in with no prompt;
  *Sign out everywhere* goes to the IdP's invalidation flow and is the one that ends the session.
  
  **The `auth` block in `config.json` is now required.** A UI that renders without login is a UI nobody
  notices is unprotected, so the validating initContainer refuses to start one — which makes this a
  coupled release: the `homelab` values must carry the block before this image rolls.
  
  No API call changed. An unauthenticated request still returns everything; attaching the bearer token
  is the next piece of work.

## 0.7.2

### Patch Changes

- [`8046bc5`](https://github.com/radoslavirha/iot-miniservers/commit/8046bc5e20911838609caef053f1a5d209c3cd82) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies
- Updated dependencies [[`8046bc5`](https://github.com/radoslavirha/iot-miniservers/commit/8046bc5e20911838609caef053f1a5d209c3cd82)]:
  - @radoslavirha/ui-kit@1.0.1
  - @radoslavirha/ui-runtime@0.2.1

## 0.7.1

### Patch Changes

- [`c286c71`](https://github.com/radoslavirha/iot-miniservers/commit/c286c71d13b0675e51cb812eeb68a821600e4291) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Declare a numeric UID in the config-validator images.

  The validator stages used `USER node`. Kubernetes verifies `runAsNonRoot: true`
  against the image's configured user and cannot map a username to a UID — that
  mapping lives in the image's `/etc/passwd`, which the kubelet does not read — so
  it fails closed:

  ```text
  CreateContainerConfigError: container has runAsNonRoot and image has
  non-numeric user (node), cannot verify user is non-root
  ```

  This blocked the first `validate: true` sync on both sandbox clusters. `USER 1000`
  is the same user (`node` in `node:*-alpine`), stated in the form Kubernetes can
  verify, so the image satisfies `runAsNonRoot` without the chart having to supply
  `runAsUser`.

  No behaviour change outside Kubernetes: the validator still runs as uid 1000 and
  still works under a read-only root filesystem.

## 0.7.0

### Minor Changes

- [`85e81bf`](https://github.com/radoslavirha/iot-miniservers/commit/85e81bf0dd6e3b6f06d841a0f1f59a255e936fd8) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Release validator image for frontends

## 0.6.0

### Minor Changes

- [`09a3ba1`](https://github.com/radoslavirha/iot-miniservers/commit/09a3ba182730cf56a5a680e3784cb7bb85218722) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Health check for frontends

- [`09a3ba1`](https://github.com/radoslavirha/iot-miniservers/commit/09a3ba182730cf56a5a680e3784cb7bb85218722) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Add health checks and runtime-config validation to the frontends.

  Both nginx images now expose an exact-match `/healthz` for the Kubernetes probes,
  shared from the new `@radoslavirha/nginx-runtime` package so the four nginx
  config files cannot drift.

  Each UI's runtime config is now described by a single Zod schema, used in two
  places from the same source file: the browser (`loadRuntimeConfig`) and a
  standalone validator bundle run as an initContainer before nginx starts. A
  config the app cannot use now fails the pod instead of producing a Ready pod
  serving a blank page.

  Behaviour changes worth noting on rollout:

  - The images no longer ship the development `public/config.json`. A ConfigMap
    that fails to mount is now a hard failure rather than silently serving
    localhost defaults.
  - `homelab-dashboard-ui` validates `unifi.apiKey`, which nothing checked before,
    and its `/healthz` is an exact match rather than a prefix.
  - `homelab-dashboard-ui` uses the stock nginx entrypoint pipeline instead of a
    custom `ENTRYPOINT`, restoring the base image's own init steps.
  - Both apps show a single banner when their backend is unreachable or failing,
    derived from real request outcomes. A 4xx does not raise it.

### Patch Changes

- Updated dependencies [[`09a3ba1`](https://github.com/radoslavirha/iot-miniservers/commit/09a3ba182730cf56a5a680e3784cb7bb85218722), [`09a3ba1`](https://github.com/radoslavirha/iot-miniservers/commit/09a3ba182730cf56a5a680e3784cb7bb85218722)]:
  - @radoslavirha/ui-kit@1.0.0
  - @radoslavirha/ui-runtime@0.2.0

## 0.5.2

### Patch Changes

- [`4a34a89`](https://github.com/radoslavirha/iot-miniservers/commit/4a34a892fa02d4d44307e756a9cab77c1e68256a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update packages

- Updated dependencies [[`4a34a89`](https://github.com/radoslavirha/iot-miniservers/commit/4a34a892fa02d4d44307e756a9cab77c1e68256a)]:
  - @radoslavirha/ui-kit@0.2.2

## 0.5.1

### Patch Changes

- [`422cfcf`](https://github.com/radoslavirha/iot-miniservers/commit/422cfcf17880bbd18b824b20592cac85e007ec88) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update packages

- Updated dependencies [[`422cfcf`](https://github.com/radoslavirha/iot-miniservers/commit/422cfcf17880bbd18b824b20592cac85e007ec88)]:
  - @radoslavirha/ui-kit@0.2.1

## 0.5.0

### Minor Changes

- [`aeff188`](https://github.com/radoslavirha/iot-miniservers/commit/aeff188f97952da65227e41d36e7fec2626f8cb2) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies

### Patch Changes

- Updated dependencies [[`aeff188`](https://github.com/radoslavirha/iot-miniservers/commit/aeff188f97952da65227e41d36e7fec2626f8cb2)]:
  - @radoslavirha/ui-kit@0.2.0

## 0.4.2

### Patch Changes

- [`8bb6799`](https://github.com/radoslavirha/iot-miniservers/commit/8bb679916e23e64df4dd97643f1494e01ef710c2) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update packages

- Updated dependencies [[`8bb6799`](https://github.com/radoslavirha/iot-miniservers/commit/8bb679916e23e64df4dd97643f1494e01ef710c2)]:
  - @radoslavirha/ui-kit@0.1.1

## 0.4.1

### Patch Changes

- [`1a62d86`](https://github.com/radoslavirha/iot-miniservers/commit/1a62d86c15bd2e8a1feb0fdfb6d458af4c5e71fb) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Image URL fixes

## 0.4.0

### Minor Changes

- [`c56b2cf`](https://github.com/radoslavirha/iot-miniservers/commit/c56b2cf66db88c2c69cce85d2686a009ca42289f) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Nginx routing trouble

## 0.3.0

### Minor Changes

- [`62e9e05`](https://github.com/radoslavirha/iot-miniservers/commit/62e9e05d40755a69d8aa76632d95d801d1fc28ec) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Adjustments in models

## 0.2.2

### Patch Changes

- [`fb8c47d`](https://github.com/radoslavirha/iot-miniservers/commit/fb8c47dff5e38bd92f06295230b0dc1b883c411b) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Fix ingress routing

## 0.2.1

### Patch Changes

- [`6a21d27`](https://github.com/radoslavirha/iot-miniservers/commit/6a21d27ec7dae43558bb78e832e0c92dcfc3c2cc) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Test deploy

## 0.2.0

### Minor Changes

- [`e77d857`](https://github.com/radoslavirha/iot-miniservers/commit/e77d8576a2b70d8f06fd357c74fe436fc4676b74) Thanks [@radoslavirha](https://github.com/radoslavirha)! - test relase
