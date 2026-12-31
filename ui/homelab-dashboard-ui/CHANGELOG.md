# homelab-dashboard-ui

## 0.9.3

### Patch Changes

- [#697](https://github.com/radoslavirha/homelab-apps/pull/697) [`c547bd4`](https://github.com/radoslavirha/homelab-apps/commit/c547bd4d98ce4400ccf5dafd7a7c84bebb2a042e) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The shared packages come from GitHub Packages instead of this repository, without a change in behaviour.

## 0.9.2

### Patch Changes

- [#689](https://github.com/radoslavirha/homelab-apps/pull/689) [`6d1736b`](https://github.com/radoslavirha/homelab-apps/commit/6d1736b556971c85e85b0b65abff53936541cf60) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The packages of the browser apps work from another repository. `ui-runtime`, `ui-auth` and `ui-kit` compile with `erasableSyntaxOnly`, `exactOptionalPropertyTypes` and without the types of Vite, and their archives hold no specs. `nginx-runtime` has the hook that takes the slash off the end of `NGINX_BASE_PATH`, and its hooks stay executable in the archive. The texts for a missing `config.json` name no particular deployment.

- [#689](https://github.com/radoslavirha/homelab-apps/pull/689) [`6d1736b`](https://github.com/radoslavirha/homelab-apps/commit/6d1736b556971c85e85b0b65abff53936541cf60) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The status banner and the error page say what is wrong. A `403` has its own status `forbidden` and tells the user that the permission is missing. The banner no longer says "retrying", and it stays away when the browser comes back online after the API has recovered. A web page instead of `config.json` has the reason `web-page` and its own advice, `not-json` is a file that is cut off or has a syntax error. `httpUrl()` refuses a user name and a password in the address, `absolutePath()` refuses `//` and `/\` at the start. A schema that throws counts as an invalid configuration.
- Updated dependencies [[`6d1736b`](https://github.com/radoslavirha/homelab-apps/commit/6d1736b556971c85e85b0b65abff53936541cf60), [`6d1736b`](https://github.com/radoslavirha/homelab-apps/commit/6d1736b556971c85e85b0b65abff53936541cf60), [`6d1736b`](https://github.com/radoslavirha/homelab-apps/commit/6d1736b556971c85e85b0b65abff53936541cf60)]:
  - @radoslavirha/ui-runtime@0.5.0
  - @radoslavirha/ui-kit@1.3.0

## 0.9.1

### Patch Changes

- [#675](https://github.com/radoslavirha/homelab-apps/pull/675) [`22c6c77`](https://github.com/radoslavirha/homelab-apps/commit/22c6c77a11c4007b05b8405f7a2816899e9d2fbf) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `RuntimeConfigError.hintFor(error)` says what to do when `config.json` cannot be used, and the app passes it to `ConfigError` as `hint`. `ui-kit` no longer depends on `ui-runtime`. The error page and the API banner look as before.
- Updated dependencies [[`22c6c77`](https://github.com/radoslavirha/homelab-apps/commit/22c6c77a11c4007b05b8405f7a2816899e9d2fbf)]:
  - @radoslavirha/ui-runtime@0.4.0
  - @radoslavirha/ui-kit@1.2.1

## 0.9.0

### Minor Changes

- [#602](https://github.com/radoslavirha/homelab-apps/pull/602) [`93a08c4`](https://github.com/radoslavirha/homelab-apps/commit/93a08c406ab011be21bb1ad40cddbf46dd0f4ef8) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A new look on top of Mantine. A cog in the header opens a menu with the theme (System, Light or Dark, remembered by the browser) and, where there is a login, who is signed in and Log out.

### Patch Changes

- [#551](https://github.com/radoslavirha/homelab-apps/pull/551) [`81ea457`](https://github.com/radoslavirha/homelab-apps/commit/81ea4579cce446bfcaade57059d9790adbbc1327) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - The dashboard keeps retrying with backoff after a rejected UniFi API key, so it recovers by itself once the key is fixed.
- Updated dependencies [[`cbfbd90`](https://github.com/radoslavirha/homelab-apps/commit/cbfbd909c537c81058a83a4474a22451b850cd8f), [`93a08c4`](https://github.com/radoslavirha/homelab-apps/commit/93a08c406ab011be21bb1ad40cddbf46dd0f4ef8)]:
  - @radoslavirha/ui-kit@1.2.0

## 0.8.13

### Patch Changes

- [#595](https://github.com/radoslavirha/homelab-apps/pull/595) [`81d3e13`](https://github.com/radoslavirha/homelab-apps/commit/81d3e13ad8c8562a559b3c2ade956e47b40ac2a7) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Every answer of the UI images carries `X-Content-Type-Options`, `Referrer-Policy` and a `frame-ancestors` policy. The UIs cannot be shown in a frame.

## 0.8.12

### Patch Changes

- [#586](https://github.com/radoslavirha/homelab-apps/pull/586) [`e6f7d8e`](https://github.com/radoslavirha/homelab-apps/commit/e6f7d8e011f4c584be0a0171f849fb6d2ebf9d41) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The UniFi proxy sends a fixed upstream path built from the site name and forwards no query string. `unifi.site` may contain only letters, digits, `-` and `_`.

- [#586](https://github.com/radoslavirha/homelab-apps/pull/586) [`e6f7d8e`](https://github.com/radoslavirha/homelab-apps/commit/e6f7d8e011f4c584be0a0171f849fb6d2ebf9d41) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Build the image on the official `nginx:1.31-alpine` instead of `nginxinc/nginx-unprivileged`, so nginx releases arrive as soon as the official image has them. It still runs as UID 101 on port 8080, so a deployment needs no change.

## 0.8.11

### Patch Changes

- [#571](https://github.com/radoslavirha/homelab-apps/pull/571) [`0f05300`](https://github.com/radoslavirha/homelab-apps/commit/0f053007501d6307c582d737352f67f59a45baf5) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Every key of the UIs' `config.json` is described in the schema, and each UI has a generated `CONFIGURATION.md`. What the schemas accept is unchanged.

## 0.8.10

### Patch Changes

- [#557](https://github.com/radoslavirha/homelab-apps/pull/557) [`37515c0`](https://github.com/radoslavirha/homelab-apps/commit/37515c0542daba84c3bea92463966ead77b1b76c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies: the latest toolkit-hub packages, Ts.ED 8.53.2, mongoose 9.13.6 (security), OpenTelemetry JS 3.2 / 0.303, axios 1.22.0, jose 6.3.1, mqtt 5.18.1, `@modelcontextprotocol/server` 2.6.0, react-router-dom 7.18.8, vite 8.4.5 and other patch and minor releases. The refreshed lockfile also brings the fixed versions of hono, ws, cross-spawn and glob.

## 0.8.9

### Patch Changes

- [`391df4b`](https://github.com/radoslavirha/homelab-apps/commit/391df4bb048c940e4b28d1d649d3e656f6b18696) Thanks [@radoslavirha](https://github.com/radoslavirha)! - READMEs carry YAML frontmatter: `type`, `description`, `tags` and `component`.

## 0.8.8

### Patch Changes

- [#446](https://github.com/radoslavirha/homelab-apps/pull/446) [`3b5d95e`](https://github.com/radoslavirha/homelab-apps/commit/3b5d95e48cb28f2073110a76052932fd42febe84) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies (vite, react-router-dom, vitest and other patch/minor releases).

## 0.8.7

### Patch Changes

- [#349](https://github.com/radoslavirha/homelab-apps/pull/349) [`bf1b83b`](https://github.com/radoslavirha/homelab-apps/commit/bf1b83bfabedf99c4cb19eaaab0ffb0f846a7136) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Redirect slashless URLs to a relative path, so the browser stays on its own scheme and port instead of landing on http://host:8080/.

- [#350](https://github.com/radoslavirha/homelab-apps/pull/350) [`4523247`](https://github.com/radoslavirha/homelab-apps/commit/45232470ebbec2da311e98c6fe4084cd28e54ede) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - A missing hashed asset now answers 404 and index.html is served with Cache-Control: no-cache, so a reload after a deploy no longer shows a blank page.

- [#388](https://github.com/radoslavirha/homelab-apps/pull/388) [`04545d6`](https://github.com/radoslavirha/homelab-apps/commit/04545d6a5a819d5016cb9512e34ff2cc4a793a23) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The 404 for a missing hashed asset no longer carries `Cache-Control: immutable, max-age=1y`, so a rollout race can no longer leave the browser with a 404 cached for a year.

## 0.8.6

### Patch Changes

- [#327](https://github.com/radoslavirha/homelab-apps/pull/327) [`1968dbf`](https://github.com/radoslavirha/homelab-apps/commit/1968dbf791a9ffb0c91980374b33c0ff52bb9dd7) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - A service whose CNAME points at another CNAME now appears in the cluster the chain resolves to instead of disappearing from the dashboard.

- [#328](https://github.com/radoslavirha/homelab-apps/pull/328) [`9bca7f2`](https://github.com/radoslavirha/homelab-apps/commit/9bca7f20e263889a8ae35c1f3f698ae4db0e1d3a) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - A `paths` config key now matches its DNS hostname regardless of letter case.
- Updated dependencies [[`ea42b4a`](https://github.com/radoslavirha/homelab-apps/commit/ea42b4a40b23387f03dbd7907d7e9c7167b84814)]:
  - @radoslavirha/ui-runtime@0.3.3
  - @radoslavirha/ui-kit@1.1.3

## 0.8.5

### Patch Changes

- [#338](https://github.com/radoslavirha/homelab-apps/pull/338) [`0accb0e`](https://github.com/radoslavirha/homelab-apps/commit/0accb0ec2d569606d179772fa0ae8b0a297cb4ad) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Ship the previous release's changes. That release was tagged, but its run failed before any image was built (`mcp/knowledge-base` had no `deploy.json`), so it was never deployed.

## 0.8.4

### Patch Changes

- [`099d0cd`](https://github.com/radoslavirha/homelab-apps/commit/099d0cd52cbb08f3bc850569b2fd5e6ab9b31f4b) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update packages
- Updated dependencies [[`099d0cd`](https://github.com/radoslavirha/homelab-apps/commit/099d0cd52cbb08f3bc850569b2fd5e6ab9b31f4b)]:
  - @radoslavirha/ui-kit@1.1.2
  - @radoslavirha/ui-runtime@0.3.2

## 0.8.3

### Patch Changes

- [#244](https://github.com/radoslavirha/homelab-apps/pull/244) [`b7735d3`](https://github.com/radoslavirha/homelab-apps/commit/b7735d37568c983a48cdea957340e039c3272a44) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Show the "API key rejected" message instead of a permanent outage banner when the controller comes back answering 401.

- [#243](https://github.com/radoslavirha/homelab-apps/pull/243) [`7c249cd`](https://github.com/radoslavirha/homelab-apps/commit/7c249cdb9b639c8f146465de8e27aa57449e417b) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - A serverPattern whose first capture group is not numeric no longer merges all servers into one cluster.

- [#262](https://github.com/radoslavirha/homelab-apps/pull/262) [`79c51ab`](https://github.com/radoslavirha/homelab-apps/commit/79c51abc557f26ee72c6b28b1c789732bf77ba2f) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - A trailing slash on `UNIFI_HOST` no longer crash-loops nginx; a `UNIFI_HOST` with a path is refused with a clear message.

## 0.8.2

### Patch Changes

- [#128](https://github.com/radoslavirha/homelab-apps/pull/128) [`04d6ed1`](https://github.com/radoslavirha/homelab-apps/commit/04d6ed1ae1b510ee0508097c295f1310b122a919) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The dashboard now reloads its DNS records once the Unifi controller recovers, instead of staying on the stale error until the page is reloaded.

- [#167](https://github.com/radoslavirha/homelab-apps/pull/167) [`cf53ef7`](https://github.com/radoslavirha/homelab-apps/commit/cf53ef7326d27d4e02f49447db9764c8a078b2a6) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Stop rendering empty subnet clusters when every host in a subnet is excluded in the fallback grouping.

- [#137](https://github.com/radoslavirha/homelab-apps/pull/137) [`ae60a7d`](https://github.com/radoslavirha/homelab-apps/commit/ae60a7dedd183d4506b9b3e6f7a8a8e66bf4cacf) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The API status banner now reports an error when the Unifi proxy answers 200 with an unusable body instead of showing healthy.

- [#171](https://github.com/radoslavirha/homelab-apps/pull/171) [`505785a`](https://github.com/radoslavirha/homelab-apps/commit/505785a891722a4c340b198ce9b486024ec6a5b0) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Tiles for services named like an Object.prototype member (e.g. `constructor.home`) no longer get junk appended to their URL.

- [#149](https://github.com/radoslavirha/homelab-apps/pull/149) [`cf65da7`](https://github.com/radoslavirha/homelab-apps/commit/cf65da796489f63db770a01c0a7ffc9dee099021) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Config validation now rejects a `serverPattern` without a capture group instead of rendering all servers as one wrong cluster.

- [#154](https://github.com/radoslavirha/homelab-apps/pull/154) [`dfae600`](https://github.com/radoslavirha/homelab-apps/commit/dfae6006db2fc32b6233e57e1a3a9cb2c51074aa) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Keep retrying after a transient 404/408/429 from the controller proxy instead of staying on the error until reload.

- [#166](https://github.com/radoslavirha/homelab-apps/pull/166) [`377f057`](https://github.com/radoslavirha/homelab-apps/commit/377f057b977a7655df956c9d8a5b98cc20a1e727) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Dashboard keeps recovering from a failed load after a brief offline/online network blip instead of staying on the error.

- [#180](https://github.com/radoslavirha/homelab-apps/pull/180) [`e92f392`](https://github.com/radoslavirha/homelab-apps/commit/e92f39259b3787cc1a34d3fb71181ab4cbabf304) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A `paths` suffix without a leading slash no longer corrupts the tile hostname; a missing `/` is added.

- [#188](https://github.com/radoslavirha/homelab-apps/pull/188) [`cf3c22c`](https://github.com/radoslavirha/homelab-apps/commit/cf3c22c75a0f463f2da05388f64f0417cc0d6e63) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The browser tab title now follows `title` from config.json (default `Homelab dashboard`).

- [#199](https://github.com/radoslavirha/homelab-apps/pull/199) [`ae34740`](https://github.com/radoslavirha/homelab-apps/commit/ae347402fa72be9273751212e41855f56d7ac063) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - The nginx proxy now forwards only read requests for the static DNS endpoint with the UniFi API key; every other path and method under /proxy/network/ is refused.

- [#205](https://github.com/radoslavirha/homelab-apps/pull/205) [`63c4ce5`](https://github.com/radoslavirha/homelab-apps/commit/63c4ce5a615c136925051e50fe946a3590af3973) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - A rejected UniFi API key no longer shows a "sign in again" banner on the dashboard, which has no login.

- [#221](https://github.com/radoslavirha/homelab-apps/pull/221) [`d80aa53`](https://github.com/radoslavirha/homelab-apps/commit/d80aa533f332b821f87c1d9e415bb45918787275) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Cluster headers now show the anchor's real hostname instead of a hard-coded "server<N>".

- [#222](https://github.com/radoslavirha/homelab-apps/pull/222) [`d8475fe`](https://github.com/radoslavirha/homelab-apps/commit/d8475feb2b4fac65f10a975514715d2cc5a11bbe) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - A server numbered 0 now gets its own accent color instead of sharing server1's.

- [`824756b`](https://github.com/radoslavirha/homelab-apps/commit/824756b4d472000c8654370be46e29dba41be49c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies
- Updated dependencies [[`b00ffb9`](https://github.com/radoslavirha/homelab-apps/commit/b00ffb98c552cc7aa773556005049b2769fa5f18), [`824756b`](https://github.com/radoslavirha/homelab-apps/commit/824756b4d472000c8654370be46e29dba41be49c)]:
  - @radoslavirha/ui-runtime@0.3.1
  - @radoslavirha/ui-kit@1.1.1

## 0.8.1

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

## 0.8.0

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

## 0.7.0

### Minor Changes

- [`84a7d27`](https://github.com/radoslavirha/iot-miniservers/commit/84a7d2745a68192c132bd934dae7b869b871fdba) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Slim dockerfiles

## 0.6.0

### Minor Changes

- [#105](https://github.com/radoslavirha/iot-miniservers/pull/105) [`5352256`](https://github.com/radoslavirha/iot-miniservers/commit/5352256916a6d7081c2f605a04cb9ba14bce91f4) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Refactor homelab dashboard

## 0.5.1

### Patch Changes

- Updated dependencies [[`8eff9a3`](https://github.com/radoslavirha/iot-miniservers/commit/8eff9a3fc7c6aea685ad23d70158346f9c1903d6)]:
  - @radoslavirha/ui-runtime@0.3.0
  - @radoslavirha/ui-kit@1.1.0

## 0.5.0

### Minor Changes

- [`8b72e52`](https://github.com/radoslavirha/iot-miniservers/commit/8b72e52e20625d4261b9024f6e2d8300658a3906) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Move the UniFi API key out of the browser.
  
  `config.json` no longer carries `unifi.host` or `unifi.apiKey`; nginx attaches the credential to the
  proxied request with `proxy_set_header X-Api-Key`, reading `UNIFI_HOST` and `SECRET_UNIFI_API_KEY` from
  the environment. A new `10-require-unifi-env.sh` entrypoint guard fails the container fast if either is
  empty, replacing the coverage the validating initContainer loses.
  
  The runtime config contract changes, so this is a minor rather than a patch. The image itself stays
  compatible in both directions — Zod strips unknown keys, so it runs against a config.json that still
  carries the old `unifi.host` / `unifi.apiKey` as happily as one without them.

## 0.4.2

### Patch Changes

- [`8046bc5`](https://github.com/radoslavirha/iot-miniservers/commit/8046bc5e20911838609caef053f1a5d209c3cd82) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies
- Updated dependencies [[`8046bc5`](https://github.com/radoslavirha/iot-miniservers/commit/8046bc5e20911838609caef053f1a5d209c3cd82)]:
  - @radoslavirha/ui-kit@1.0.1
  - @radoslavirha/ui-runtime@0.2.1

## 0.4.1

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

## 0.4.0

### Minor Changes

- [`85e81bf`](https://github.com/radoslavirha/iot-miniservers/commit/85e81bf0dd6e3b6f06d841a0f1f59a255e936fd8) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Release validator image for frontends

## 0.3.0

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

## 0.2.2

### Patch Changes

- [`4a34a89`](https://github.com/radoslavirha/iot-miniservers/commit/4a34a892fa02d4d44307e756a9cab77c1e68256a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update packages

- Updated dependencies [[`4a34a89`](https://github.com/radoslavirha/iot-miniservers/commit/4a34a892fa02d4d44307e756a9cab77c1e68256a)]:
  - @radoslavirha/ui-kit@0.2.2

## 0.2.1

### Patch Changes

- [`422cfcf`](https://github.com/radoslavirha/iot-miniservers/commit/422cfcf17880bbd18b824b20592cac85e007ec88) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update packages

- Updated dependencies [[`422cfcf`](https://github.com/radoslavirha/iot-miniservers/commit/422cfcf17880bbd18b824b20592cac85e007ec88)]:
  - @radoslavirha/ui-kit@0.2.1

## 0.2.0

### Minor Changes

- [`aeff188`](https://github.com/radoslavirha/iot-miniservers/commit/aeff188f97952da65227e41d36e7fec2626f8cb2) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies

### Patch Changes

- Updated dependencies [[`aeff188`](https://github.com/radoslavirha/iot-miniservers/commit/aeff188f97952da65227e41d36e7fec2626f8cb2)]:
  - @radoslavirha/ui-kit@0.2.0

## 0.1.2

### Patch Changes

- [`a5bbc53`](https://github.com/radoslavirha/iot-miniservers/commit/a5bbc53ab986ad918f45dfd875d18021f4027443) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Fix nginx

## 0.1.1

### Patch Changes

- [`8bb6799`](https://github.com/radoslavirha/iot-miniservers/commit/8bb679916e23e64df4dd97643f1494e01ef710c2) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update packages

- Updated dependencies [[`8bb6799`](https://github.com/radoslavirha/iot-miniservers/commit/8bb679916e23e64df4dd97643f1494e01ef710c2)]:
  - @radoslavirha/ui-kit@0.1.1
