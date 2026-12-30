# @radoslavirha/ui-runtime

## 0.5.0

### Minor Changes

- [#689](https://github.com/radoslavirha/homelab-apps/pull/689) [`6d1736b`](https://github.com/radoslavirha/homelab-apps/commit/6d1736b556971c85e85b0b65abff53936541cf60) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `useApiStatus` counts how often the API came back (`recoveryCount`) and can be switched off with `enabled`, for an app where nobody is signed in. `ApiStatusProvider` with `useReportApiOutcome` and `useApiRecoveryCount`, and `RuntimeConfigProvider` with `useRuntimeConfig`, come from the package. After signing out, the QR manager shows no status of the last session and asks its API nothing.

- [#689](https://github.com/radoslavirha/homelab-apps/pull/689) [`6d1736b`](https://github.com/radoslavirha/homelab-apps/commit/6d1736b556971c85e85b0b65abff53936541cf60) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The status banner and the error page say what is wrong. A `403` has its own status `forbidden` and tells the user that the permission is missing. The banner no longer says "retrying", and it stays away when the browser comes back online after the API has recovered. A web page instead of `config.json` has the reason `web-page` and its own advice, `not-json` is a file that is cut off or has a syntax error. `httpUrl()` refuses a user name and a password in the address, `absolutePath()` refuses `//` and `/\` at the start. A schema that throws counts as an invalid configuration.

### Patch Changes

- [#689](https://github.com/radoslavirha/homelab-apps/pull/689) [`6d1736b`](https://github.com/radoslavirha/homelab-apps/commit/6d1736b556971c85e85b0b65abff53936541cf60) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The packages of the browser apps work from another repository. `ui-runtime`, `ui-auth` and `ui-kit` compile with `erasableSyntaxOnly`, `exactOptionalPropertyTypes` and without the types of Vite, and their archives hold no specs. `nginx-runtime` has the hook that takes the slash off the end of `NGINX_BASE_PATH`, and its hooks stay executable in the archive. The texts for a missing `config.json` name no particular deployment.

## 0.4.0

### Minor Changes

- [#675](https://github.com/radoslavirha/homelab-apps/pull/675) [`22c6c77`](https://github.com/radoslavirha/homelab-apps/commit/22c6c77a11c4007b05b8405f7a2816899e9d2fbf) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `RuntimeConfigError.hintFor(error)` says what to do when `config.json` cannot be used, and the app passes it to `ConfigError` as `hint`. `ui-kit` no longer depends on `ui-runtime`. The error page and the API banner look as before.

## 0.3.3

### Patch Changes

- [#311](https://github.com/radoslavirha/homelab-apps/pull/311) [`ea42b4a`](https://github.com/radoslavirha/homelab-apps/commit/ea42b4a40b23387f03dbd7907d7e9c7167b84814) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - useApiStatus restores degraded/unauthenticated after an offline→online blip instead of reporting ok.

## 0.3.2

### Patch Changes

- [`099d0cd`](https://github.com/radoslavirha/homelab-apps/commit/099d0cd52cbb08f3bc850569b2fd5e6ab9b31f4b) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update packages

## 0.3.1

### Patch Changes

- [#178](https://github.com/radoslavirha/homelab-apps/pull/178) [`b00ffb9`](https://github.com/radoslavirha/homelab-apps/commit/b00ffb98c552cc7aa773556005049b2769fa5f18) Thanks [@radoslavirha](https://github.com/radoslavirha)! - useApiStatus no longer resets a degraded or unauthenticated status to ok when the browser fires an `online` event.

- [`824756b`](https://github.com/radoslavirha/homelab-apps/commit/824756b4d472000c8654370be46e29dba41be49c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies

## 0.3.0

### Minor Changes

- [#100](https://github.com/radoslavirha/iot-miniservers/pull/100) [`8eff9a3`](https://github.com/radoslavirha/iot-miniservers/commit/8eff9a3fc7c6aea685ad23d70158346f9c1903d6) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Keep a browser session alive, and stop reporting a dead one as healthy.
  
  Three defects that only showed up in a browser, all of which passed the test suite:
  
  - **Nothing renewed the token.** `automaticSilentRenew` is off — correctly, it uses a hidden iframe and
    Authentik sets `X-Frame-Options: DENY` — but nothing replaced it, so a tab open past the 30-minute
    lifetime held a dead token. Renewal is now a top-level `prompt=none` redirect scheduled a minute
    before expiry, and it returns the user to the page they were on rather than the landing route.
  - **`getAccessToken()` did not check expiry**, so the request seam attached that dead token.
  - **A `401` classified as a healthy backend.** `classifyResponse` mapped every 4xx to `client-error`,
    which is right for a validation error and wrong for an expired session: the user saw a green banner
    and a raw failure string with nothing prompting a re-login. 401 and 403 are now an `unauthorized`
    outcome and surface as `unauthenticated`, with banner copy that says to sign in again rather than
    claiming a retry is coming.
  
  `<AuthCallback>` moves into `@radoslavirha/ui-auth`. It takes `navigate` as a **prop** rather than
  calling `useNavigate()` internally, because a single-screen app should not have to adopt a router to
  get a login. It owns the single-exchange guard, the `returnTo` handling and the basename stripping —
  all three are things every frontend would otherwise reimplement, and the exchange guard is invisible
  without a browser because the first exchange succeeds and the user still lands signed in.
  
  `@radoslavirha/ui-kit` gains the `unauthenticated` banner state, deliberately worded apart from
  `degraded`: nothing is broken and nothing is retrying, so "having problems — retrying" would be a lie
  that makes the user wait for a recovery that cannot come.

## 0.2.1

### Patch Changes

- [`8046bc5`](https://github.com/radoslavirha/iot-miniservers/commit/8046bc5e20911838609caef053f1a5d209c3cd82) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies

## 0.2.0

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
