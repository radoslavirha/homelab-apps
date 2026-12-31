# interactive-map-feeder

## 0.18.6

### Patch Changes

- [#697](https://github.com/radoslavirha/homelab-apps/pull/697) [`c547bd4`](https://github.com/radoslavirha/homelab-apps/commit/c547bd4d98ce4400ccf5dafd7a7c84bebb2a042e) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The shared packages come from GitHub Packages instead of this repository, without a change in behaviour.

## 0.18.5

### Patch Changes

- [#686](https://github.com/radoslavirha/homelab-apps/pull/686) [`ff43f82`](https://github.com/radoslavirha/homelab-apps/commit/ff43f828ad75f6f5c2a37fb53e1074cf9d9359dd) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - The radar image route answered `502` because `intranet.chmi.cz` no longer resolves: set `externalApis.CHMI_PORTAL.baseURL` to `https://produkty.chmi.cz` in the deployment's configuration.

## 0.18.4

### Patch Changes

- [#683](https://github.com/radoslavirha/homelab-apps/pull/683) [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A 401 has the `WWW-Authenticate` header, and the log says why a caller was refused: `AUTH_REFUSED` with the methods, the reason and its detail, `AUTH_FORBIDDEN` with the subject and the required roles. `AuthenticationService` logs `AUTH_CONFIG` at start itself, through the app's `@radoslavirha/tsed-logger`, which is a peer now. `@Authenticate` takes at least one method, and `auth.verifications` counts a request once, also on a route with several methods.

- [#683](https://github.com/radoslavirha/homelab-apps/pull/683) [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The app stops at boot, naming the key, when a value under `auth` could never verify a token: an unknown algorithm or an empty list of them, `HS*` for a JWKS, a public key that does not fit its algorithm, a JWKS address that is not `http` or `https`, a `timeoutMs` above 2147483647, an empty `rolesClaim`.

- [#683](https://github.com/radoslavirha/homelab-apps/pull/683) [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The app stops at boot, naming the key, when an enabled signal under `otel` has an exporter address that is not `http` or `https`, or has no path: the exporters use the address as it is and add no `/v1/traces`. The address of a disabled signal is not checked.
- Updated dependencies [[`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a), [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a), [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a), [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a), [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a), [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a)]:
  - @radoslavirha/auth@0.7.0
  - @radoslavirha/tsed-auth@0.7.0
  - @radoslavirha/otel@0.8.0

## 0.18.3

### Patch Changes

- [#681](https://github.com/radoslavirha/homelab-apps/pull/681) [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456) Thanks [@radoslavirha](https://github.com/radoslavirha)! - An upstream call whose caller hung up is logged as the warning `Upstream HTTP request aborted`, and its error is passed on untranslated. Before, it was logged as a failure and became a 502 that said the external API could not be reached.

- [#681](https://github.com/radoslavirha/homelab-apps/pull/681) [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A crash ends the process with exit code 1, also when stopping the platform or flushing the telemetry fails or takes longer than 10 seconds. Before, a stop that failed called the crash handler again without end, and a crash ended with exit code 0.

- [#681](https://github.com/radoslavirha/homelab-apps/pull/681) [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `UpstreamFailure` reads the status and the body of the upstream's answer from a caught error, and tells a failed token request from a failed call.

- [#681](https://github.com/radoslavirha/homelab-apps/pull/681) [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `timeout.ms` has to be at least 1, and `timeout.ms` and `retry.backoffMs` at most 2147483647. A timeout of 0 refused every call, and Node fires a longer timer at once, so no such value ever worked.

- [#681](https://github.com/radoslavirha/homelab-apps/pull/681) [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The logged address of an upstream call has no query any more. Parameters written into the path are logged under `query` with the others and masked by the same `redactPaths`, so a credential in the path no longer reaches the log.
- Updated dependencies [[`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456), [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456), [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456), [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456), [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456), [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456)]:
  - @radoslavirha/tsed-http-provider@0.5.0
  - @radoslavirha/tsed-health@0.6.0

## 0.18.2

### Patch Changes

- [#678](https://github.com/radoslavirha/homelab-apps/pull/678) [`32d63b4`](https://github.com/radoslavirha/homelab-apps/commit/32d63b4db7835bcbc5cd0be91af1db1fec1e1807) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Remove dependencies that nothing in the app uses, among them `compression`, `cookie-parser` and `@tsed/platform-cache`. The apps behave as before.

- [#677](https://github.com/radoslavirha/homelab-apps/pull/677) [`064d4f4`](https://github.com/radoslavirha/homelab-apps/commit/064d4f45b6717d02008a8c7f0fc2d8f15f7b9fad) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `typescript` and `@radoslavirha/config-typescript` are dev dependencies, so the images no longer contain the TypeScript compiler.
- Updated dependencies [[`064d4f4`](https://github.com/radoslavirha/homelab-apps/commit/064d4f45b6717d02008a8c7f0fc2d8f15f7b9fad), [`32d63b4`](https://github.com/radoslavirha/homelab-apps/commit/32d63b4db7835bcbc5cd0be91af1db1fec1e1807)]:
  - @radoslavirha/auth@0.6.4
  - @radoslavirha/tsed-auth@0.6.0
  - @radoslavirha/tsed-health@0.5.1
  - @radoslavirha/tsed-http-provider@0.4.1

## 0.18.1

### Patch Changes

- [#631](https://github.com/radoslavirha/homelab-apps/pull/631) [`414dc12`](https://github.com/radoslavirha/homelab-apps/commit/414dc12fca63530fad6c46e61b8c634a2ac02be7) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Build with tsdown instead of SWC. Behaviour does not change. The image no longer holds `@swc/helpers`.

- [#630](https://github.com/radoslavirha/homelab-apps/pull/630) [`43eedb6`](https://github.com/radoslavirha/homelab-apps/commit/43eedb649358fac536e45e660227bd1b51dc7abb) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `degraded()` of the HTTP provider names the external APIs whose circuit breaker is not closed. It replaces `breakers()`, `authBreakers()` and `breakerCheck`, so `health` no longer depends on `resilience`, and none of the four packages re-exports what `resilience` owns. `/health` answers as before.
- Updated dependencies [[`43eedb6`](https://github.com/radoslavirha/homelab-apps/commit/43eedb649358fac536e45e660227bd1b51dc7abb), [`414dc12`](https://github.com/radoslavirha/homelab-apps/commit/414dc12fca63530fad6c46e61b8c634a2ac02be7), [`ce2d1e5`](https://github.com/radoslavirha/homelab-apps/commit/ce2d1e57ce1c1534b6db5902dfc7c60f22310343)]:
  - @radoslavirha/tsed-health@0.5.0
  - @radoslavirha/tsed-http-provider@0.4.0
  - @radoslavirha/tsed-auth@0.5.6

## 0.18.0

### Minor Changes

- [#608](https://github.com/radoslavirha/homelab-apps/pull/608) [`55de346`](https://github.com/radoslavirha/homelab-apps/commit/55de346a0f0a61dcb15e61bfa2259afed624c656) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Every error is answered with the same JSON object (`name`, `message`, `status`, `errors`), with `@radoslavirha/tsed-platform` 8.0.0. Without `errorDetails` an unexpected error answers name and message of its status, such as `INTERNAL_SERVER_ERROR`, instead of the text `InternalServerError`. A client that disconnects before the answer is finished is logged as `Request aborted` at `warn`.

### Patch Changes

- [#620](https://github.com/radoslavirha/homelab-apps/pull/620) [`7cc4a60`](https://github.com/radoslavirha/homelab-apps/commit/7cc4a601f8dc1c059538c94ede84b2386a2a7da8) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A crash by a value that is not an `Error`, such as `Promise.reject()`, is logged with that value. Before, the log held a `TypeError` of the crash handler, or no message at all.

- [#589](https://github.com/radoslavirha/homelab-apps/pull/589) [`96e6bec`](https://github.com/radoslavirha/homelab-apps/commit/96e6becfed8dd766c7c35109aca23abc7c8300bf) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update `@radoslavirha/tsed-swagger` to 9.2.4. Swagger UI shows the "Select a definition" dropdown when an API has more than one document: in `miot-bridge-api` you can switch between `api` and `commands`.

- [#612](https://github.com/radoslavirha/homelab-apps/pull/612) [`8fa335e`](https://github.com/radoslavirha/homelab-apps/commit/8fa335e4f4a2c6688233ec37777c893181aea42f) Thanks [@radoslavirha](https://github.com/radoslavirha)! - An error answer takes nothing from the answer of an upstream, with `@radoslavirha/tsed-platform` 8.0.2. An unexpected error of an HTTP client was answered with the upstream's status and headers and is a 500 now: in `knowledge-base-api`, a 401 or 403 of GitHub for a write became one of the API. An HTTP exception keeps its own name, `errors` and headers when another error caused it.
- Updated dependencies [[`7cc4a60`](https://github.com/radoslavirha/homelab-apps/commit/7cc4a601f8dc1c059538c94ede84b2386a2a7da8), [`7486539`](https://github.com/radoslavirha/homelab-apps/commit/7486539824fb63f8fbe9663d14a7f80777c2ce10), [`55de346`](https://github.com/radoslavirha/homelab-apps/commit/55de346a0f0a61dcb15e61bfa2259afed624c656), [`96e6bec`](https://github.com/radoslavirha/homelab-apps/commit/96e6becfed8dd766c7c35109aca23abc7c8300bf)]:
  - @radoslavirha/tsed-health@0.4.0
  - @radoslavirha/tsed-http-provider@0.3.1
  - @radoslavirha/auth@0.6.3
  - @radoslavirha/otel@0.7.4
  - @radoslavirha/tsed-auth@0.5.5

## 0.17.2

### Patch Changes

- Updated dependencies [[`b9e1ddd`](https://github.com/radoslavirha/homelab-apps/commit/b9e1dddb5a137da26daa2df95c9a001fd94347cb)]:
  - @radoslavirha/otel@0.7.3

## 0.17.1

### Patch Changes

- [#599](https://github.com/radoslavirha/homelab-apps/pull/599) [`e323180`](https://github.com/radoslavirha/homelab-apps/commit/e323180e678a80f76e9b7267f12f409b68182edf) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - `/health` reports an upstream as degraded while the circuit breaker of its token request is open.

- [#600](https://github.com/radoslavirha/homelab-apps/pull/600) [`cc40a49`](https://github.com/radoslavirha/homelab-apps/commit/cc40a496d22b8b2946fe3b9a24698f63d6dce9be) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - A circuit breaker can open at low call rates with the new `circuitBreaker.minimumCalls` key, so `/health` reports a ČHMÚ outage once the key is set.
- Updated dependencies [[`e323180`](https://github.com/radoslavirha/homelab-apps/commit/e323180e678a80f76e9b7267f12f409b68182edf), [`7023f47`](https://github.com/radoslavirha/homelab-apps/commit/7023f47fcd065127c341a762d5bbc26757aa5051)]:
  - @radoslavirha/tsed-http-provider@0.3.0
  - @radoslavirha/tsed-health@0.3.11

## 0.17.0

### Minor Changes

- [#591](https://github.com/radoslavirha/homelab-apps/pull/591) [`6c7619e`](https://github.com/radoslavirha/homelab-apps/commit/6c7619e5694e1f416971a12b3b29ea55cd2f9dfe) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update the toolkit-hub packages, among them `@radoslavirha/tsed-platform` 7.0.0 and `@radoslavirha/tsed-mongoose` 6.0.0, and axios 1.23.0. The new configuration key `errorDetails` (default `false`) puts message and stack into every error answer. Without it an unexpected error answers only `InternalServerError`, in local runs too. An error named `MongooseError` or `MongoError` answers 500 instead of 400, validation errors no longer repeat the rejected value, and an error in a log line gives name, message and stack only. `mongodb.enabled` is now required where MongoDB is configured.

### Patch Changes

- [#595](https://github.com/radoslavirha/homelab-apps/pull/595) [`81d3e13`](https://github.com/radoslavirha/homelab-apps/commit/81d3e13ad8c8562a559b3c2ade956e47b40ac2a7) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The headers configured for an HTTP provider belong to its own origin: a redirect to another origin is followed without them.
- Updated dependencies [[`81d3e13`](https://github.com/radoslavirha/homelab-apps/commit/81d3e13ad8c8562a559b3c2ade956e47b40ac2a7), [`6c7619e`](https://github.com/radoslavirha/homelab-apps/commit/6c7619e5694e1f416971a12b3b29ea55cd2f9dfe)]:
  - @radoslavirha/tsed-http-provider@0.2.19
  - @radoslavirha/auth@0.6.2
  - @radoslavirha/otel@0.7.2
  - @radoslavirha/tsed-auth@0.5.4

## 0.16.22

### Patch Changes

- [#564](https://github.com/radoslavirha/homelab-apps/pull/564) [`6856fa9`](https://github.com/radoslavirha/homelab-apps/commit/6856fa9988899964e0b6372f30ba39dfc5b24412) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Build the image on `gcr.io/distroless/nodejs24-debian13:nonroot`. The Debian 12 tag no longer gets updates.

## 0.16.21

### Patch Changes

- [#557](https://github.com/radoslavirha/homelab-apps/pull/557) [`37515c0`](https://github.com/radoslavirha/homelab-apps/commit/37515c0542daba84c3bea92463966ead77b1b76c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies: the latest toolkit-hub packages, Ts.ED 8.53.2, mongoose 9.13.6 (security), OpenTelemetry JS 3.2 / 0.303, axios 1.22.0, jose 6.3.1, mqtt 5.18.1, `@modelcontextprotocol/server` 2.6.0, react-router-dom 7.18.8, vite 8.4.5 and other patch and minor releases. The refreshed lockfile also brings the fixed versions of hono, ws, cross-spawn and glob.
- Updated dependencies [[`37515c0`](https://github.com/radoslavirha/homelab-apps/commit/37515c0542daba84c3bea92463966ead77b1b76c)]:
  - @radoslavirha/auth@0.6.1
  - @radoslavirha/otel@0.7.1
  - @radoslavirha/tsed-auth@0.5.3
  - @radoslavirha/tsed-health@0.3.10
  - @radoslavirha/tsed-http-provider@0.2.18

## 0.16.20

### Patch Changes

- [#529](https://github.com/radoslavirha/homelab-apps/pull/529) [`cdd1962`](https://github.com/radoslavirha/homelab-apps/commit/cdd1962ec364da4064510ae0d96a58cd3eae0218) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Bump toolkit-hub packages to their latest releases: `@radoslavirha/tsed-logger` 0.8.2 (the logged error response body no longer carries the request query string), `@radoslavirha/tsed-configuration` 0.11.5, `@radoslavirha/tsed-platform` 6.0.11 and `@radoslavirha/tsed-swagger` 9.1.26.
- Updated dependencies [[`2e3439a`](https://github.com/radoslavirha/homelab-apps/commit/2e3439a305e020417a04d2c3fc224bf2b14075fe), [`cdd1962`](https://github.com/radoslavirha/homelab-apps/commit/cdd1962ec364da4064510ae0d96a58cd3eae0218)]:
  - @radoslavirha/auth@0.6.0
  - @radoslavirha/tsed-auth@0.5.2
  - @radoslavirha/tsed-http-provider@0.2.17

## 0.16.19

### Patch Changes

- Updated dependencies [[`f749745`](https://github.com/radoslavirha/homelab-apps/commit/f7497451b918bef6acab8588d2fbedd7e562505a)]:
  - @radoslavirha/tsed-health@0.3.9

## 0.16.18

### Patch Changes

- [#495](https://github.com/radoslavirha/homelab-apps/pull/495) [`6a9bd08`](https://github.com/radoslavirha/homelab-apps/commit/6a9bd08401427a0cf6301770c3d437b0938c96f3) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Bump toolkit-hub packages to their latest releases: `@radoslavirha/tsed-platform` 6.0.9 (Ts.ED TRACE/DEBUG lines are dropped from the logger bridge), `@radoslavirha/tsed-mongoose` 5.1.6, `@radoslavirha/tsed-configuration` 0.11.4, `@radoslavirha/tsed-swagger` 9.1.24, and `@radoslavirha/config-vitest` 0.6.0 for tests.
- Updated dependencies [[`6a9bd08`](https://github.com/radoslavirha/homelab-apps/commit/6a9bd08401427a0cf6301770c3d437b0938c96f3)]:
  - @radoslavirha/tsed-auth@0.5.1

## 0.16.17

### Patch Changes

- [`391df4b`](https://github.com/radoslavirha/homelab-apps/commit/391df4bb048c940e4b28d1d649d3e656f6b18696) Thanks [@radoslavirha](https://github.com/radoslavirha)! - READMEs carry YAML frontmatter: `type`, `description`, `tags` and `component`.

## 0.16.16

### Patch Changes

- [#461](https://github.com/radoslavirha/homelab-apps/pull/461) [`7280b6e`](https://github.com/radoslavirha/homelab-apps/commit/7280b6eaa983e16263ebe31a6fd29674379878ca) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Internal: helpers moved from exported functions into classes, and callers moved to the class-based `@radoslavirha/auth` / `@radoslavirha/tsed-auth` API. No behaviour change.

- [#460](https://github.com/radoslavirha/homelab-apps/pull/460) [`bbc2b11`](https://github.com/radoslavirha/homelab-apps/commit/bbc2b11a79f42c9f5cfbbe16797b2a53c93331ef) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update `@radoslavirha/tsed-logger` to 0.8.0, `config-typescript` to 1.2.0, `config-vitest` to 0.5.0, `tsed-common` to 0.7.4, `tsed-platform` to 6.0.7, `tsed-configuration` to 0.11.2, `tsed-swagger` to 9.1.22 and `tsed-mongoose` to 5.1.5. Ts.ED packages now build with decorator metadata (`design:paramtypes`), and specs compile with Vite's Oxc transform instead of SWC. knowledge-base-api's `LoggerProvider` passes its `metaProvider` inside the single `Logger` options object.

- [#461](https://github.com/radoslavirha/homelab-apps/pull/461) [`7280b6e`](https://github.com/radoslavirha/homelab-apps/commit/7280b6eaa983e16263ebe31a6fd29674379878ca) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update toolkit-hub: `tsed-configuration` 0.11.3, `tsed-logger` 0.8.1, `tsed-platform` 6.0.8, `tsed-swagger` 9.1.23.
- Updated dependencies [[`7280b6e`](https://github.com/radoslavirha/homelab-apps/commit/7280b6eaa983e16263ebe31a6fd29674379878ca), [`7280b6e`](https://github.com/radoslavirha/homelab-apps/commit/7280b6eaa983e16263ebe31a6fd29674379878ca), [`bbc2b11`](https://github.com/radoslavirha/homelab-apps/commit/bbc2b11a79f42c9f5cfbbe16797b2a53c93331ef), [`7280b6e`](https://github.com/radoslavirha/homelab-apps/commit/7280b6eaa983e16263ebe31a6fd29674379878ca), [`bbc2b11`](https://github.com/radoslavirha/homelab-apps/commit/bbc2b11a79f42c9f5cfbbe16797b2a53c93331ef)]:
  - @radoslavirha/auth@0.5.0
  - @radoslavirha/tsed-auth@0.5.0
  - @radoslavirha/tsed-health@0.3.8
  - @radoslavirha/tsed-http-provider@0.2.16

## 0.16.15

### Patch Changes

- [#452](https://github.com/radoslavirha/homelab-apps/pull/452) [`2c01cef`](https://github.com/radoslavirha/homelab-apps/commit/2c01cef22a41cb1d4ef47374510d15ec2e2a9fa2) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update `@radoslavirha/tsed-configuration` to 0.11.1, `@radoslavirha/tsed-platform` to 6.0.6 and `@radoslavirha/tsed-swagger` to 9.1.21. In `CONFIGURATION.md`, every nested object, union and union variant is now its own closed `<details>` block, indented under its parent, and a union is printed in full wherever it occurs instead of pointing back to an earlier copy.
- Updated dependencies [[`2c01cef`](https://github.com/radoslavirha/homelab-apps/commit/2c01cef22a41cb1d4ef47374510d15ec2e2a9fa2)]:
  - @radoslavirha/tsed-auth@0.4.3

## 0.16.14

### Patch Changes

- [`d4e8f21`](https://github.com/radoslavirha/homelab-apps/commit/d4e8f210912ac3b2fcbe40ed8b3cbbf0db0d6b2b) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update `@radoslavirha/tsed-configuration` to 0.11.0, `@radoslavirha/tsed-platform` to 6.0.5 and `@radoslavirha/tsed-swagger` to 9.1.20. `CONFIGURATION.md` now collapses alternative configurations and per-entry blocks (e.g. each `externalApis` entry) into `<details>` sections.
- Updated dependencies [[`d4e8f21`](https://github.com/radoslavirha/homelab-apps/commit/d4e8f210912ac3b2fcbe40ed8b3cbbf0db0d6b2b)]:
  - @radoslavirha/tsed-auth@0.4.2

## 0.16.13

### Patch Changes

- [#446](https://github.com/radoslavirha/homelab-apps/pull/446) [`3b5d95e`](https://github.com/radoslavirha/homelab-apps/commit/3b5d95e48cb28f2073110a76052932fd42febe84) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Ship `CONFIGURATION.md`, a configuration reference generated from the config schema and pinned by a test, and update dependencies: the latest toolkit-hub packages (`@radoslavirha/tsed-configuration` 0.10.0, `@radoslavirha/utils` 0.11.0, `@radoslavirha/tsed-logger` 0.7.11 and patch releases), Ts.ED 8.46, mongoose 9.12 and other patch/minor releases.

- [#449](https://github.com/radoslavirha/homelab-apps/pull/449) [`3539f97`](https://github.com/radoslavirha/homelab-apps/commit/3539f9729aa84585a240da181eb847619123d9c1) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Upgrade OpenTelemetry JS to 3.x (SDK 3.1, experimental 0.301): `@opentelemetry/sdk-trace` replaces `sdk-trace-node`, and resources now also carry `os.*` and `service.instance.id`.

- [#449](https://github.com/radoslavirha/homelab-apps/pull/449) [`3539f97`](https://github.com/radoslavirha/homelab-apps/commit/3539f9729aa84585a240da181eb847619123d9c1) Thanks [@radoslavirha](https://github.com/radoslavirha)! - New `otel.resourceAttributes` config key: extra resource attributes (string, number or boolean) on every span, metric and log record. `service.name` and `service.version` stay app-owned and are rejected.
- Updated dependencies [[`3b5d95e`](https://github.com/radoslavirha/homelab-apps/commit/3b5d95e48cb28f2073110a76052932fd42febe84), [`3539f97`](https://github.com/radoslavirha/homelab-apps/commit/3539f9729aa84585a240da181eb847619123d9c1), [`3539f97`](https://github.com/radoslavirha/homelab-apps/commit/3539f9729aa84585a240da181eb847619123d9c1)]:
  - @radoslavirha/auth@0.4.1
  - @radoslavirha/tsed-http-provider@0.2.15
  - @radoslavirha/otel@0.7.0
  - @radoslavirha/tsed-auth@0.4.1
  - @radoslavirha/tsed-health@0.3.7

## 0.16.12

### Patch Changes

- Updated dependencies [[`0c4b327`](https://github.com/radoslavirha/homelab-apps/commit/0c4b3276fcf804b8f90ec09616c66d326dc10410)]:
  - @radoslavirha/auth@0.4.0
  - @radoslavirha/tsed-auth@0.4.0

## 0.16.11

### Patch Changes

- [#414](https://github.com/radoslavirha/homelab-apps/pull/414) [`5b0d05f`](https://github.com/radoslavirha/homelab-apps/commit/5b0d05fdf9a8614d6cba048fefa41d15fa318e4d) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - City LEDs now light for ≥60 dBZ storm cores, which ČHMÚ draws white.
- Updated dependencies [[`7b3d6bb`](https://github.com/radoslavirha/homelab-apps/commit/7b3d6bb2d9895c4dd7136b6391fb51f588b39247)]:
  - @radoslavirha/tsed-http-provider@0.2.14

## 0.16.10

### Patch Changes

- Updated dependencies []:
  - @radoslavirha/tsed-http-provider@0.2.13
  - @radoslavirha/tsed-health@0.3.6

## 0.16.9

### Patch Changes

- Updated dependencies []:
  - @radoslavirha/tsed-http-provider@0.2.12
  - @radoslavirha/tsed-health@0.3.5

## 0.16.8

### Patch Changes

- [#359](https://github.com/radoslavirha/homelab-apps/pull/359) [`e95a35b`](https://github.com/radoslavirha/homelab-apps/commit/e95a35b4b2140144eff88b53b147d7a02890c34b) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Cities no longer light up for pale radar echoes where precipitation does not reach the ground.
- Updated dependencies []:
  - @radoslavirha/tsed-http-provider@0.2.11

## 0.16.7

### Patch Changes

- Updated dependencies []:
  - @radoslavirha/tsed-health@0.3.4

## 0.16.6

### Patch Changes

- [#338](https://github.com/radoslavirha/homelab-apps/pull/338) [`0accb0e`](https://github.com/radoslavirha/homelab-apps/commit/0accb0ec2d569606d179772fa0ae8b0a297cb4ad) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Ship the previous release's changes. That release was tagged, but its run failed before any image was built (`mcp/knowledge-base` had no `deploy.json`), so it was never deployed.

## 0.16.5

### Patch Changes

- [`099d0cd`](https://github.com/radoslavirha/homelab-apps/commit/099d0cd52cbb08f3bc850569b2fd5e6ab9b31f4b) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update packages
- Updated dependencies [[`20c61e5`](https://github.com/radoslavirha/homelab-apps/commit/20c61e558621cba57a2b2ae95d902d44ac35baab), [`099d0cd`](https://github.com/radoslavirha/homelab-apps/commit/099d0cd52cbb08f3bc850569b2fd5e6ab9b31f4b)]:
  - @radoslavirha/auth@0.3.0
  - @radoslavirha/otel@0.6.5
  - @radoslavirha/tsed-auth@0.3.1
  - @radoslavirha/tsed-health@0.3.3
  - @radoslavirha/tsed-http-provider@0.2.10

## 0.16.4

### Patch Changes

- [#314](https://github.com/radoslavirha/homelab-apps/pull/314) [`9cbc3e8`](https://github.com/radoslavirha/homelab-apps/commit/9cbc3e85ad73a671261c3c1eb3aba52b33d1e3f0) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Add specs for `RadarService` and `RadarImageService`, and lint against `new` providers in tests (no runtime change).

- [#318](https://github.com/radoslavirha/homelab-apps/pull/318) [`f702e82`](https://github.com/radoslavirha/homelab-apps/commit/f702e82af1f5241db3f51234bf87981472aa8660) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `GET /data-sources/:dataSource/image` now sends PNG bytes to match its declared `image/png`. Before, it sent the JPEG format of the ČHMÚ surface map.

## 0.16.3

### Patch Changes

- [#304](https://github.com/radoslavirha/homelab-apps/pull/304) [`d5b67cb`](https://github.com/radoslavirha/homelab-apps/commit/d5b67cb7293177913233282fcac87de11563b933) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Use CommonUtils.isEmpty instead of a raw length check in UpstreamHealthCheck; no behaviour change.
- Updated dependencies [[`d5b67cb`](https://github.com/radoslavirha/homelab-apps/commit/d5b67cb7293177913233282fcac87de11563b933), [`d5b67cb`](https://github.com/radoslavirha/homelab-apps/commit/d5b67cb7293177913233282fcac87de11563b933), [`d5b67cb`](https://github.com/radoslavirha/homelab-apps/commit/d5b67cb7293177913233282fcac87de11563b933), [`6bd3255`](https://github.com/radoslavirha/homelab-apps/commit/6bd32558bf2a34f2e3160a799d2618c3961853b5)]:
  - @radoslavirha/auth@0.2.2
  - @radoslavirha/tsed-auth@0.3.0
  - @radoslavirha/tsed-http-provider@0.2.9

## 0.16.2

### Patch Changes

- [#289](https://github.com/radoslavirha/homelab-apps/pull/289) [`a217ecd`](https://github.com/radoslavirha/homelab-apps/commit/a217ecd51ae76b61ee6ae368a8a445bebfd63e3e) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Request validation is now strict: `?radius=null` and other wrongly typed query values are rejected with 400 instead of being coerced.

- [#269](https://github.com/radoslavirha/homelab-apps/pull/269) [`e24a54e`](https://github.com/radoslavirha/homelab-apps/commit/e24a54ebfcd575dd466887a74ddcec897b1e9290) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - City LED colour from the radar is now an actual radar colour: transparent (no rain) pixels no longer darken it when rain only partly covers the sampling window.

- [#285](https://github.com/radoslavirha/homelab-apps/pull/285) [`37b2e61`](https://github.com/radoslavirha/homelab-apps/commit/37b2e61fcd4bb3cdbf5a209b90d629d9a1c63008) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Radar city colours no longer pick up the projection strips, legend, frame or label at large radii.
- Updated dependencies [[`bc14ed5`](https://github.com/radoslavirha/homelab-apps/commit/bc14ed5c75e154089fd6ff05a5e84be73ca4da9e), [`d67638d`](https://github.com/radoslavirha/homelab-apps/commit/d67638d551c197e7a380e65cca20c2d4e468626c), [`5ca23a4`](https://github.com/radoslavirha/homelab-apps/commit/5ca23a41bec2e6e382038ff332de3a5ac04e5bf7)]:
  - @radoslavirha/otel@0.6.4
  - @radoslavirha/tsed-http-provider@0.2.8
  - @radoslavirha/tsed-health@0.3.2

## 0.16.1

### Patch Changes

- [#126](https://github.com/radoslavirha/homelab-apps/pull/126) [`e4e3900`](https://github.com/radoslavirha/homelab-apps/commit/e4e3900198ee38ae77bc1b56c344e3b224e0cf4a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Reject a negative or oversized `radius` query parameter with 400 instead of returning NaN (null) city colours.

- [#207](https://github.com/radoslavirha/homelab-apps/pull/207) [`95cdd81`](https://github.com/radoslavirha/homelab-apps/commit/95cdd81df00b17932a69f39d38162698402b2f65) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Radar city colours and city dots are now sampled at the correct position (Mercator projection and correct bottom latitude).

- [#214](https://github.com/radoslavirha/homelab-apps/pull/214) [`e276783`](https://github.com/radoslavirha/homelab-apps/commit/e2767833d9dd3d355a3f8008a863ae69da2619a4) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Radar routes fall back to the previous published composite instead of returning 502 while the current 5-minute slot is not yet published.

- [`824756b`](https://github.com/radoslavirha/homelab-apps/commit/824756b4d472000c8654370be46e29dba41be49c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies
- Updated dependencies [[`1be7a0d`](https://github.com/radoslavirha/homelab-apps/commit/1be7a0d96854461f62c726e3de31c63d579341ae), [`cec1af1`](https://github.com/radoslavirha/homelab-apps/commit/cec1af19636fb4fcf5bb70b4e82a03a4cfb94f8d), [`37c509a`](https://github.com/radoslavirha/homelab-apps/commit/37c509af829b91561f12e8f9977155db8e9f2178), [`0a461a0`](https://github.com/radoslavirha/homelab-apps/commit/0a461a071568a6dec7294e4b8d99c1737909c35e), [`fb91de6`](https://github.com/radoslavirha/homelab-apps/commit/fb91de63e3153ea82048e1f3c2e0499163db3455), [`b63acb5`](https://github.com/radoslavirha/homelab-apps/commit/b63acb5585ae94c5b6bcdf09fe9477c9aef5e9e9), [`5b0afe3`](https://github.com/radoslavirha/homelab-apps/commit/5b0afe3c441136965e85847e5489a31d01459765), [`51ead60`](https://github.com/radoslavirha/homelab-apps/commit/51ead60f15ae873246c83aafe464fb46a3269945), [`d62060c`](https://github.com/radoslavirha/homelab-apps/commit/d62060cd2a3f4c4f6da4a02c0625772467560730), [`824756b`](https://github.com/radoslavirha/homelab-apps/commit/824756b4d472000c8654370be46e29dba41be49c)]:
  - @radoslavirha/otel@0.6.3
  - @radoslavirha/tsed-health@0.3.1
  - @radoslavirha/tsed-http-provider@0.2.7
  - @radoslavirha/auth@0.2.1
  - @radoslavirha/tsed-auth@0.2.1

## 0.16.0

### Minor Changes

- [`e193ea6`](https://github.com/radoslavirha/homelab-apps/commit/e193ea667be9768ad48c12e915bb8841b2d6ac00) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Leave CORS to the gateway: upgrade to `@radoslavirha/tsed-platform` 5.0.6
  
  `BaseServer` no longer registers `cors()` (which reflected any origin with credentials) or
  `methodOverride()`, so the APIs emit no `Access-Control-*` headers. CORS for
  `qr-manager-api` comes from the Traefik headers middleware in `homelab`
  (radoslavirha/homelab#10), which must be deployed before this release.
  
  `BaseServer` now registers its middleware stack from its own `$beforeRoutesInit`, so the
  `$beforeRoutesInit() { this.registerMiddlewares(); }` blocks in each `Server.ts` are gone.
  The direct `cors` / `method-override` dependencies are removed.
  
  Also picks up `@radoslavirha/tsed-logger` 0.7.3 (request logs no longer carry the raw
  query string in `url`) and `@radoslavirha/tsed-swagger` 9.1.10.

## 0.15.0

### Minor Changes

- [`828ad47`](https://github.com/radoslavirha/homelab-apps/commit/828ad4728e725e7a8d80d46c006e8131358126e9) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Drop the `/v1` prefix and the `src/v1` / `src/global` split
  
  **Breaking:** routes move from `/v1/data-sources/...` to `/data-sources/...`, matching
  every other API in the repo. The LaskaKit map firmware (`iot-esphome`) polls
  `/data-sources/radar/cities/iot` and has to be reflashed with the new URL when this
  deploys. `/health/*` is unchanged.
  
  The OpenAPI document is renamed from `v1` to `api` (`SwaggerDocs.API`), like
  `qr-manager-api` and `miot-bridge-api`.
  
  Source layout is now flat — `controllers/`, `handlers/`, `endpoints/`, `services/`,
  `providers/`, `health/`, `models/` (config models under `models/config/`) — the same
  shape as the other APIs.

## 0.14.0

### Minor Changes

- [`a6b10f5`](https://github.com/radoslavirha/iot-miniservers/commit/a6b10f57a2505ea0c48e9d28a2a7fc8486be99bd) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Build the API images on distroless
  
  `runtime-base` moves from `node:24-trixie-slim` to
  `gcr.io/distroless/nodejs24-debian12:nonroot`: no shell, no package manager, 10 OS
  packages instead of 79. Images drop ~96MB each (qr-manager-api 349MB → 253MB).
  
  The distroless ENTRYPOINT is already the node binary, so `CMD` now carries node's
  arguments and the leading `node` word is gone. The OTel preload survives that move —
  verified by an OTLP sink receiving spans and by `trace_id` still appearing in logs.
  
  Debugging has no shell: `kubectl exec <pod> -- /nodejs/bin/node -e '…'` (absolute
  path), with `fs.readdirSync` / `fs.readFileSync` / `fetch` standing in for `ls` /
  `cat` / `curl`, or `kubectl debug --image=busybox --target=<container>` for a real
  shell without changing the image.
  
  The image's user is UID 65532 rather than 1000. The homelab values should follow for
  consistency, but they are not a hard coupling — verified that the image runs
  correctly when the chart pins 1000, because the copied files stay world-readable.

## 0.13.1

### Patch Changes

- [`d402b87`](https://github.com/radoslavirha/iot-miniservers/commit/d402b871c7d2f4096dc333b1a7c5e389e96778d8) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Bound the shutdown sequence with an optional hard deadline
  
  `createShutdownHandler` gains `hardDeadlineMs` and `onHardDeadline`. Nothing previously
  bounded the drain: a connection that never closes, or a `platform.stop()` stuck on a
  dependency, burned the whole termination grace period and ended in SIGKILL — which also
  discarded the batched spans, metrics and logs the drain produced, i.e. the exact telemetry
  that would explain the hang.
  
  Off by default. The three APIs set 10s, which fits inside their chart budget of
  preStop 10s + drain 5s < terminationGracePeriodSeconds 30s, and log
  `SERVER_SHUTDOWN_TIMEOUT` with the elapsed time before exiting non-zero.
- Updated dependencies [[`d402b87`](https://github.com/radoslavirha/iot-miniservers/commit/d402b871c7d2f4096dc333b1a7c5e389e96778d8)]:
  - @radoslavirha/tsed-health@0.3.0

## 0.13.0

### Minor Changes

- [`5c05e0f`](https://github.com/radoslavirha/iot-miniservers/commit/5c05e0f4356127b1bfeb84bd72b291bec14e99a7) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Slim dockerfile

## 0.12.2

### Patch Changes

- [`d2e5109`](https://github.com/radoslavirha/iot-miniservers/commit/d2e51095231d53546b6e4b6ee29d82605580c77d) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Fix CHMI raster images source
- Updated dependencies [[`d7e18b1`](https://github.com/radoslavirha/iot-miniservers/commit/d7e18b1b64e5af39e73a631f78698958f58f59c0)]:
  - @radoslavirha/tsed-http-provider@0.2.6

## 0.12.1

### Patch Changes

- [`df04cd6`](https://github.com/radoslavirha/iot-miniservers/commit/df04cd652d15b571b0cc4276ad73911763121fe8) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Log the `AUTH_CONFIG` boot summary (trusted issuers, audiences, no secrets) on startup, matching `qr-manager-api`. Previously these two apps enforced auth but gave no boot-time signal of what they'd accept.

## 0.12.0

### Minor Changes

- [#100](https://github.com/radoslavirha/iot-miniservers/pull/100) [`353489c`](https://github.com/radoslavirha/iot-miniservers/commit/353489c382e7438f464493181c3b30785f557605) Thanks [@radoslavirha](https://github.com/radoslavirha)! - One trust domain, not two.
  
  The LaskaKit map logs in against the same identity provider as a person does, from its own Authentik
  application. From this API's side that is not a different kind of authentication — it is the same
  bearer JWT from a neighbouring issuer. So `AuthMethod.Device` is gone, its config entry is folded into
  `auth.IDP.trustedIssuers` as a second row, and the map's route carries no decorator of its own.
  
  **Why the original shape was wrong.** A trust domain answers "do we believe this signature"; it was
  being used to answer "what kind of thing is calling", which is authorization. The cost showed up in
  scaling: because a domain is named in code and every guarded route names a domain, onboarding device
  number two would have needed a change in this repo — a deployment of the thing being consumed, to admit
  a consumer. As an issuer row it is configuration, per environment, and costs nothing.
  
  Restricting the map's route to the map is still available and is now in the right place:
  `@RequireRoles` on a role its service account holds. It is not currently wanted — every route here
  reads public ČHMÚ data, and what the token buys is that the surface is not anonymous and that a leaked
  credential is revocable at the IdP, which follows from the map having its own application rather than
  from how this API is configured.
  
  The integration tests changed with it: the map's issuer is now admitted on all four routes, and the
  refusals that matter — no credential, forged signature, wrong audience, expired, non-bearer scheme —
  are unchanged.

- [#100](https://github.com/radoslavirha/iot-miniservers/pull/100) [`8eff9a3`](https://github.com/radoslavirha/iot-miniservers/commit/8eff9a3fc7c6aea685ad23d70158346f9c1903d6) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Admit people and the LaskaKit map, separately.
  
  Every route now requires a bearer token, across two trust domains that are not interchangeable: `IDP`
  on the three routes a person uses, `DEVICE` on the single route the map polls. A person's token is
  refused on the map's route and the map's token everywhere else.
  
  **The map has no credential yet, so its route answers `401` until one is issued.** The runbook is in
  this API's README: an Authentik confidential client with `client_credentials`, a service account bound
  to its group, and — in the same change, not as a follow-up — moving the ESPHome request to TLS. Over
  cleartext the `client_secret` crosses the LAN on every refresh, so whoever captures one refresh mints
  tokens indefinitely and a short token lifetime buys nothing.
  
  Nothing here is protecting a secret; every route reads public ČHMÚ data. What the split protects is the
  other direction: the map's credential lives in flash on a board on a cleartext LAN hop, so it is the
  one most likely to leak, and it reaches exactly one endpoint — including whatever is added later.
  
  The device's token carries `aud` and `iss` of its **own** client rather than this API's, and the API
  trusts that pair explicitly. No Authentik scope mapping, and no role claim is read.

### Patch Changes

- Updated dependencies [[`8eff9a3`](https://github.com/radoslavirha/iot-miniservers/commit/8eff9a3fc7c6aea685ad23d70158346f9c1903d6)]:
  - @radoslavirha/auth@0.2.0
  - @radoslavirha/tsed-auth@0.2.0
  - @radoslavirha/tsed-http-provider@0.2.5

## 0.11.11

### Patch Changes

- [`8046bc5`](https://github.com/radoslavirha/iot-miniservers/commit/8046bc5e20911838609caef053f1a5d209c3cd82) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies
- Updated dependencies [[`8046bc5`](https://github.com/radoslavirha/iot-miniservers/commit/8046bc5e20911838609caef053f1a5d209c3cd82)]:
  - @radoslavirha/otel@0.6.2
  - @radoslavirha/tsed-health@0.2.1
  - @radoslavirha/tsed-http-provider@0.2.4

## 0.11.10

### Patch Changes

- [#75](https://github.com/radoslavirha/iot-miniservers/pull/75) [`67cf7d6`](https://github.com/radoslavirha/iot-miniservers/commit/67cf7d6d1ad6d99c8afcfe42ef4101190d7e3276) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Rebuild and redeploy after the changesets v3 upgrade skipped three release cycles

## 0.11.9

### Patch Changes

- [`3d969d2`](https://github.com/radoslavirha/iot-miniservers/commit/3d969d2d51fa57ff9ac117e7520e836c698b94cf) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Fix changeset release

## 0.11.8

### Patch Changes

- [`ec7c551`](https://github.com/radoslavirha/iot-miniservers/commit/ec7c55100731d2ea1790b5f7785ea4f0b8f5efcc) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Fix changeset releases

## 0.11.7

### Patch Changes

- [`b14ef8c`](https://github.com/radoslavirha/iot-miniservers/commit/b14ef8cedc63a488bc7dbfb62791601135129443) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Enable the `@radoslavirha/utils` reuse lint rules in every workspace that depends on `utils`.
  
  The rules flag a hand-written check that the toolkit already provides a type predicate for —
  `=== null`, `=== undefined`, `typeof x === 'string' | 'boolean' | 'number' | 'function'`,
  `instanceof Date`, `Array.isArray`, `JSON.parse(JSON.stringify(...))` — and a `lodash` import that
  should come from `utils` instead. Each message names the replacement and what it narrows to.
  
  They ship from `@radoslavirha/utils/eslint`, **not** `@radoslavirha/config-eslint`, so that a rule
  and the method it recommends are released together and a project can never be advised to call
  something its installed version lacks. Nothing needed installing — `utils` is already a dependency
  at the required version everywhere the rules are now enabled; this is wiring only:
  
  ```js
  import PreferUtils from '@radoslavirha/utils/eslint';
  
  export default config(...Config, ...PreferUtils);
  ```
  
  Enabled in the seven workspaces that depend on `utils`, and deliberately not in the four that do
  not (`health`, `resilience`, `tsed-resilience`, `ui-*`), where the rules would only produce noise.
  The ruleset already excludes `*.spec.ts`: `expect(Array.isArray(x)).toBe(true)` is asserting a raw
  fact about a value, and routing it through a toolkit guard would partly test the toolkit.
  
  Every finding is fixed rather than suppressed, so the baseline is **zero warnings** and
  `--max-warnings 0` passes today. That is the point of doing it this way: the rules are graded
  `warn` because a raw check is occasionally the clearer choice, but a permanently-warning baseline
  makes the next real finding invisible and forces every reader to re-derive which of the standing
  warnings were deliberate. A clean baseline keeps the signal, and leaves the option of enforcing it.

- [`8026b4f`](https://github.com/radoslavirha/iot-miniservers/commit/8026b4f7cf12742daf881790796bb06f14e61074) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update packages
- Updated dependencies [[`b14ef8c`](https://github.com/radoslavirha/iot-miniservers/commit/b14ef8cedc63a488bc7dbfb62791601135129443), [`b14ef8c`](https://github.com/radoslavirha/iot-miniservers/commit/b14ef8cedc63a488bc7dbfb62791601135129443), [`b14ef8c`](https://github.com/radoslavirha/iot-miniservers/commit/b14ef8cedc63a488bc7dbfb62791601135129443)]:
  - @radoslavirha/otel@0.6.1
  - @radoslavirha/tsed-http-provider@0.2.3

## 0.11.6

### Patch Changes

- [`fe19ecb`](https://github.com/radoslavirha/iot-miniservers/commit/fe19ecb0468ec0e5a93379a4b988e573b88c3df2) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Give every non-HTTP entry point a root span, trace the miot device call, and give scheduled work a
  reusable metric set.

  1,065 of 1,067 log lines carried no `trace_id`, which was never a logging problem:
  `WinstonInstrumentation` stamps the id off the active span, and outside the MQTT paths no span
  was ever active. The same absence turned every poller DB call into a **parentless single-span
  trace** — mongoose auto-instrumentation starting a fresh trace because there was no parent —
  arriving at ~0.35/s, roughly 7,500 per 6 hours, enough that a 6h Tempo search returned nothing
  else.

  `packages/otel` gains the primitive the MQTT helpers already implied: `withSpan`, plus
  `withEntryPointSpan` (roots a trace for work this process starts by itself) and `withClientSpan`
  (nested, for an outbound call). `mqttTracing` now builds on it instead of carrying its own copy of
  the settle-and-record logic. `withSpan` also takes `suppress`, which runs the callback with
  tracing suppressed rather than creating a span — the "not sampled" case for a high-frequency
  caller, and not the same as skipping the wrapper, since with no span _and_ no suppression the
  calls underneath start orphan traces again.

  ## Metrics for scheduled work

  Spans answer _what happened in this one run_, which for a cron is the less useful question: a cron
  is deterministic, so a fault that recurs every tick shows up in any of them. What an operator needs
  is _is this job running, how long does it take, is it failing_, always-on, without opening Tempo.

  `packages/otel` gains `runJob`, which emits the entry-point span **and** three metrics from one
  call, so the next cron gets both signals without its author thinking about either — and crucially,
  **a run sampled out of tracing still records its metrics**. Traces are sampled; metrics are not.
  If the two were wired separately, the sampling rate would silently become the run rate.

  | Metric             | Instrument | Unit     | Attributes                     |
  | ------------------ | ---------- | -------- | ------------------------------ |
  | `job.run.duration` | Histogram  | `s`      | `job.name`, `job.run.outcome`  |
  | `job.run.skips`    | Counter    | `{skip}` | `job.name`, `job.skip.reason`  |
  | `job.run.items`    | Counter    | `{item}` | `job.name`, `job.item.outcome` |

  No separate executions counter — the histogram's `count` series is the run rate and its outcome
  split is the failure rate. `job.name` is a bounded static set of constants; span attributes are
  deliberately never copied onto a metric, so no call site can put a device id on one. Explicit
  bucket boundaries (10ms–5min) replace the SDK default, which is built for milliseconds and would
  report every quantile of these sub-second jobs as 0. `job.*` is repo-local: OpenTelemetry has no
  convention for an in-process scheduled job, `faas.*` would claim FaaS semantics a `setTimeout` does
  not have, and `cicd.pipeline.run.*` lent its shape but not its entity.

  In `miot-bridge-api`:

  - **The poll tick** is one root span with a child span per device, so the device lookup, override
    lookup and UDP read finally nest under the thing that caused them. A tick with nothing due opens
    no span at all. Ticks are head-sampled — at most one per `polling.traceIntervalMs` (new,
    optional, default 60s), plus every tick that polls a device already mid-failure, because that is
    the case the spans exist for. An always-on tick span would be ~17k identical traces a day and
    would have replaced the flood rather than removed it. The cost: a property change detected in a
    sampled-out tick publishes its notification untraced; `traceIntervalMs: 0` traces every tick.
    Every tick — sampled or not — records `job.run.duration`, and every device polled records a
    `job.run.items` outcome. The item outcome is what makes the poller legible: a device fault is
    caught per device and turned into back-off, so the _run_ always succeeds, and run outcome alone
    would report a perfectly healthy job with every device dead. A tick with nothing due counts a
    `nothing_due` skip, the only thing separating an idle poller from a dead one once every device is
    in back-off. The startup subscription load is a job too, so a slow or throwing load is visible as
    the reason a live-looking poller polls nothing.
  - **No `overrun` skip is emitted, and that is deliberate.** `scheduleNext` re-arms a `setTimeout`
    in `tick`'s `finally`, after the awaited work, so exactly one timer is ever armed and the
    `_ticking` guard is unreachable; counting it would create a series that can only read zero. The
    real consequence of that scheduler shape is that a slow tick makes the job run _late_ rather than
    skip — the effective period is `intervalMs + tick duration`. That needs no metric either: for a
    self-rescheduling chain there is no missed deadline to be late against, and
    `1 / (rate(job_run_duration_seconds_count) + rate(job_run_skips_total))` is the effective period.
    The `overrun` value stays defined for the first fixed-rate job, which genuinely can skip.
  - **The UDP listener gets no `job.*` metric.** A datagram from Loxone is request traffic whose rate
    a client sets, not work this process scheduled; filing it under `job.*` would break every panel
    reading a run rate off these instruments.
  - **The inbound UDP listener** raises a CONSUMER span per datagram, covering the reply as well as
    the command, with `network.transport` / `network.peer.*` / `network.local.port` and the
    `miot.*` command attributes. Loxone sends no trace context, so it is deliberately a root.
  - **The miot device call** raises a CLIENT span at the `DeviceCommandService` and
    `DeviceDiscoveryService` seams, carrying `server.address`, `server.port`, `network.transport`
    and `miot.device.id`. The transport is raw `dgram` with a 10s timeout and no telemetry, so a
    device that had dropped off the LAN previously showed up as ten silent seconds inside an HTTP or
    MQTT span with nothing to say what was being waited on. `@radoslavirha/miot-device` keeps its
    no-OpenTelemetry rule; it only exports `MIOT_DEFAULT_PORT` so the span cannot claim a port the
    transport never used.
  - Span names, tracer scopes, `job.name` values and `miot.*` attribute keys move to
    `src/otel/telemetry.ts`. The dead `src/otel/index.ts` in all three APIs — a duplicate of
    `getTracer`/`getMeter` from `@radoslavirha/otel`, imported nowhere — is gone.

- Updated dependencies [[`fe19ecb`](https://github.com/radoslavirha/iot-miniservers/commit/fe19ecb0468ec0e5a93379a4b988e573b88c3df2)]:
  - @radoslavirha/otel@0.6.0

## 0.11.5

### Patch Changes

- Updated dependencies [[`b3c30db`](https://github.com/radoslavirha/iot-miniservers/commit/b3c30db5964b8a55e912c6442dcf47ddd3a1e1ee)]:
  - @radoslavirha/otel@0.5.0

## 0.11.4

### Patch Changes

- [`6c82bdb`](https://github.com/radoslavirha/iot-miniservers/commit/6c82bdb4db625aaec873d51b4343d23b508e84bb) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Fix root documentation page

## 0.11.3

### Patch Changes

- Updated dependencies [[`d1d7337`](https://github.com/radoslavirha/iot-miniservers/commit/d1d73375fdbfe1a4df0407c63a6ba910944e3c4e)]:
  - @radoslavirha/tsed-http-provider@0.2.2

## 0.11.2

### Patch Changes

- Updated dependencies [[`a97c558`](https://github.com/radoslavirha/iot-miniservers/commit/a97c558d31f8ae3095b1d1553626f9fd2e625896)]:
  - @radoslavirha/tsed-http-provider@0.2.1

## 0.11.1

### Patch Changes

- [#61](https://github.com/radoslavirha/iot-miniservers/pull/61) [`9bec12c`](https://github.com/radoslavirha/iot-miniservers/commit/9bec12c6b3fc8cdb9cc910c155647ef0d48862d3) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Flush OTEL on shutdown.

  `onStopped: () => openTelemetry.shutdown()` runs after the platform stops, so the drain's
  spans, logs and metrics reach the collector instead of dying with the process. The
  `uncaughtException` / `unhandledRejection` path flushes too — the crash's own telemetry is
  the trace most worth having and the one that was always lost.

- Updated dependencies [[`9bec12c`](https://github.com/radoslavirha/iot-miniservers/commit/9bec12c6b3fc8cdb9cc910c155647ef0d48862d3), [`9bec12c`](https://github.com/radoslavirha/iot-miniservers/commit/9bec12c6b3fc8cdb9cc910c155647ef0d48862d3)]:
  - @radoslavirha/otel@0.4.0
  - @radoslavirha/tsed-health@0.2.0

## 0.11.0

### Minor Changes

- [`8616300`](https://github.com/radoslavirha/iot-miniservers/commit/86163000f67cbfd7388aa1a39e4fd1cf24d6cf9b) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Add Kubernetes health endpoints: `/health/live`, `/health/ready` and `/health`, mounted at
  the root rather than under `/v1` so the probe path matches every other app.

  Readiness deliberately does **not** depend on the upstream ČHMÚ APIs. Failing readiness on
  a third-party outage would remove this pod from the Service's Endpoints during an incident
  nobody here can fix, turning someone else's outage into ours for no benefit. Instead the
  upstreams are reported as a non-critical check: `/health` degrades to `warn` while
  `/health/ready` keeps answering 200. Alert on the `warn`; do not act on it in the cluster.

  The signal is passive — it reads the circuit breakers already guarding real traffic, so no
  synthetic request is issued and an idle upstream cannot raise a false alarm.

  SIGTERM now drains before shutting down: readiness starts failing immediately, in-flight
  requests are given time to finish, and `platform.stop()` is awaited. Previously it was
  neither awaited nor guarded against a second signal, and `beforeExit` could trigger a
  shutdown that was never requested.

## 0.10.2

### Patch Changes

- [#54](https://github.com/radoslavirha/iot-miniservers/pull/54) [`830cac2`](https://github.com/radoslavirha/iot-miniservers/commit/830cac2c4aac6a671b4ad9b4c80046e2d07b1d0d) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Route every outbound HTTP call through configured, logged clients.

  **`@radoslavirha/http-provider`**

  `factory.get(key)` now returns an `HttpClient` — this package's own transport-neutral contract —
  instead of an `AxiosInstance`. **This changes the public return type.** Axios is an
  implementation detail: auth, resilience and configuration are already this package's concerns, so
  exposing a third-party client's API as ours tied every consumer to it and made the transport
  impossible to change. A single internal adapter is now the only place that speaks axios.

  Client methods resolve to the **response body**, options are transport-neutral (`headers`,
  `params`, `signal`, `responseType: 'json' | 'text' | 'binary'`), and `raw` remains as an escape
  hatch for integrations and tests.

  The package stays framework-agnostic and gains **no** logging. Instead it exposes an
  `onInstanceCreated(instance, key, role)` hook, called for each new client _before_ auth and
  resilience interceptors attach. Ordering is the point: axios runs response interceptors in
  registration order, so anything registered through the hook observes a raw failure before the
  401 auth handler recovers it. The token-exchange auth call now runs through the provider's
  resilience policy instead of bare axios, and is surfaced through the hook with `role: 'auth'`.

  **`@radoslavirha/tsed-http-provider`** (new package)

  Injectable `HttpProviderService` that builds clients from `externalApis` configuration and adds
  what the framework-agnostic core leaves out:

  - **Logging** — one line per outbound exchange, scoped per API (`HTTP_CLIENT:<key>`), attached
    through the hook. Redaction is delegated to `@radoslavirha/redaction`, sharing the
    `{ enabled, redactPaths }` vocabulary with `tsed-logger`'s inbound `requests` section;
    redactors compile once per API, never per request. Auth headers are redacted by default and
    non-textual responses log as `[[ BINARY ]]`.
  - **Failure translation** — a response interceptor maps transport failures onto Ts.ED
    exceptions: circuit open to `ServiceUnavailable`, timeout or cancellation to `GatewayTimeout`,
    upstream error or unreachable host to `BadGateway`, keeping the original as `origin`. It is
    attached _after_ the auth interceptor, so a 401 still reaches the auth retry untranslated.
    Previously an external outage surfaced as a raw axios stack in a 500.
  - **Client resolution** — an `@InjectHttpClient(key)` property decorator, built on Ts.ED's
    `@Inject(token, transform)`.

  `externalApis` parsing requires listed enum keys and intentionally tolerates unknown extra keys
  at runtime for rolling-deployment compatibility (extra keys are stripped after parsing).

  `Logger` is resolved from the DI container, so subclasses pass only configuration. Endpoint
  services therefore need no base class, no constructor and no try/catch, and never name an HTTP
  library. Deserialization stays a separate concern — endpoints call `Serializer` from
  `@radoslavirha/tsed-common` directly.

  **APIs**

  - `interactive-map-feeder-api`: ČHMÚ base URLs moved from hardcoded strings into `externalApis`
    (`CHMI_PORTAL`, `CHMI_OPENDATA` — two distinct hosts). Transport wrappers now live under
    `src/v1/endpoints/chmi` as `ChmiPortalEndpoint` and `ChmiRadarEndpoint`, and
    `RadarService`/`RadarImageService` depend on those endpoint wrappers instead of transport-owning
    services.
  - `miot-bridge-api`: `MiotSpecV2Endpoint` reads its base URL from `externalApis.MIOT_SPEC`;
    `specUrl()` still returns an absolute URL, now composed from the client's configured `baseURL`.
    The pre-existing `http` config section keeps its original meaning (notification settings) and
    is untouched.

  Deployment note: `interactive-map-feeder-api` and `miot-bridge-api` need the new `externalApis`
  block added to their ConfigMaps before rollout. Logging defaults are metadata-only (`enabled: true`
  with payload sections disabled unless explicitly enabled).

- Updated dependencies [[`830cac2`](https://github.com/radoslavirha/iot-miniservers/commit/830cac2c4aac6a671b4ad9b4c80046e2d07b1d0d)]:
  - @radoslavirha/tsed-http-provider@0.2.0

## 0.10.1

### Patch Changes

- [`4a34a89`](https://github.com/radoslavirha/iot-miniservers/commit/4a34a892fa02d4d44307e756a9cab77c1e68256a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update packages

- Updated dependencies [[`4a34a89`](https://github.com/radoslavirha/iot-miniservers/commit/4a34a892fa02d4d44307e756a9cab77c1e68256a)]:
  - @radoslavirha/otel@0.3.2

## 0.10.0

### Minor Changes

- [`066fff7`](https://github.com/radoslavirha/iot-miniservers/commit/066fff712957dd5d0ae36fe98cb2cdfcd218804c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Fix sharp imports

### Patch Changes

- [`422cfcf`](https://github.com/radoslavirha/iot-miniservers/commit/422cfcf17880bbd18b824b20592cac85e007ec88) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update packages

- Updated dependencies [[`422cfcf`](https://github.com/radoslavirha/iot-miniservers/commit/422cfcf17880bbd18b824b20592cac85e007ec88)]:
  - @radoslavirha/otel@0.3.1

## 0.9.0

### Minor Changes

- [`26233ea`](https://github.com/radoslavirha/iot-miniservers/commit/26233ea6e6ae6792dc7dd863bf788aa64d00d4e9) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update chmi URLs

## 0.8.1

### Patch Changes

- [`065250c`](https://github.com/radoslavirha/iot-miniservers/commit/065250c3c2a1f91797e1f8bb6e6db318a88ff93f) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Startup script fix

## 0.8.0

### Minor Changes

- [`aeff188`](https://github.com/radoslavirha/iot-miniservers/commit/aeff188f97952da65227e41d36e7fec2626f8cb2) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies

### Patch Changes

- Updated dependencies [[`aeff188`](https://github.com/radoslavirha/iot-miniservers/commit/aeff188f97952da65227e41d36e7fec2626f8cb2), [`ccd9628`](https://github.com/radoslavirha/iot-miniservers/commit/ccd9628a9d80104c53779572a720546229720e19)]:
  - @radoslavirha/otel@0.3.0

## 0.7.2

### Patch Changes

- [`8bb6799`](https://github.com/radoslavirha/iot-miniservers/commit/8bb679916e23e64df4dd97643f1494e01ef710c2) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update packages

- Updated dependencies [[`8bb6799`](https://github.com/radoslavirha/iot-miniservers/commit/8bb679916e23e64df4dd97643f1494e01ef710c2)]:
  - @radoslavirha/otel@0.2.2

## 0.7.1

### Patch Changes

- [`6a21d27`](https://github.com/radoslavirha/iot-miniservers/commit/6a21d27ec7dae43558bb78e832e0c92dcfc3c2cc) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Test deploy

- Updated dependencies [[`6a21d27`](https://github.com/radoslavirha/iot-miniservers/commit/6a21d27ec7dae43558bb78e832e0c92dcfc3c2cc)]:
  - @radoslavirha/otel@0.2.1

## 0.7.0

### Minor Changes

- [`e77d857`](https://github.com/radoslavirha/iot-miniservers/commit/e77d8576a2b70d8f06fd357c74fe436fc4676b74) Thanks [@radoslavirha](https://github.com/radoslavirha)! - test relase

- [`f820b31`](https://github.com/radoslavirha/iot-miniservers/commit/f820b31645a39d9e68adddefca68bd0127fe6dcb) Thanks [@radoslavirha](https://github.com/radoslavirha)! - OTEL updates

### Patch Changes

- Updated dependencies [[`e77d857`](https://github.com/radoslavirha/iot-miniservers/commit/e77d8576a2b70d8f06fd357c74fe436fc4676b74)]:
  - @radoslavirha/otel@0.2.0

## 0.6.0

### Minor Changes

- [`025b7db`](https://github.com/radoslavirha/iot-miniservers/commit/025b7db8f242024cc17c0406b63ef9c344159860) Thanks [@radoslavirha](https://github.com/radoslavirha)! - OTEL

## 0.5.0

### Minor Changes

- [`5c4f307`](https://github.com/radoslavirha/iot-miniservers/commit/5c4f30794812819a3350341cc7e0d8fcfb533edb) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Implement logger

## 0.4.4

### Patch Changes

- [`e585962`](https://github.com/radoslavirha/iot-miniservers/commit/e58596279df17e882007d2dbdb7967e7ae9b9fe5) Thanks [@radoslavirha](https://github.com/radoslavirha)! - CI bugs

## 0.4.3

### Patch Changes

- [`94f9770`](https://github.com/radoslavirha/iot-miniservers/commit/94f9770ac9a3de6e6decbc121c3b247d18b9dd57) Thanks [@radoslavirha](https://github.com/radoslavirha)! - CI bugs

## 0.4.2

### Patch Changes

- [`f3e45e5`](https://github.com/radoslavirha/iot-miniservers/commit/f3e45e5cbe74996468ea7d1894cb0049209a37d8) Thanks [@radoslavirha](https://github.com/radoslavirha)! - CI fixing

## 0.4.1

### Patch Changes

- [`f8c44dc`](https://github.com/radoslavirha/iot-miniservers/commit/f8c44dcfaa3b7dd865fea0cd9d67cc690cde7161) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Separate miot logic

## 0.4.0

### Minor Changes

- [`54e2c78`](https://github.com/radoslavirha/iot-miniservers/commit/54e2c787e0fc0b13a3fab8fcc593f9be96f1f87e) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Spring vibe coding cleanup

## 0.3.0

### Minor Changes

- [`7a7df98`](https://github.com/radoslavirha/iot-miniservers/commit/7a7df98b39c395711b5187e96da906ce6e59e77e) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update toolkit-hub

## 0.2.6

### Patch Changes

- [`91cbbea`](https://github.com/radoslavirha/iot-miniservers/commit/91cbbea93b784e02bc3d98a0dc9510a287c8c194) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Test release

## 0.2.5

### Patch Changes

- [`10c964e`](https://github.com/radoslavirha/iot-miniservers/commit/10c964e49a8bbdd9856f70395b3eefdda85985d6) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Build issues

## 0.2.4

### Patch Changes

- [`0d504b7`](https://github.com/radoslavirha/iot-miniservers/commit/0d504b7e0fcf1b28ad59e8bb1b01844777e75073) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Fix docs build in CI

## 0.2.3

### Patch Changes

- [`7d56cb7`](https://github.com/radoslavirha/iot-miniservers/commit/7d56cb7e7467f7b06a848522a60d10aefec9dd78) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Fix build issues

## 0.2.2

### Patch Changes

- [`acb47f7`](https://github.com/radoslavirha/iot-miniservers/commit/acb47f7fdd3a9b332bc5bda009b3e9ff3c8953b0) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Improve docs build

## 0.2.1

### Patch Changes

- [`2d0434e`](https://github.com/radoslavirha/iot-miniservers/commit/2d0434ef7643841284d2c96368ed53adef02434c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Fixed build after changes in toolkit-hub packages

## 0.2.0

### Minor Changes

- [`0d94528`](https://github.com/radoslavirha/iot-miniservers/commit/0d94528330e54d0f57a6fd436ec81e7d1c889f5f) Thanks [@radoslavirha](https://github.com/radoslavirha)! - General improvements

## 0.1.2

### Patch Changes

- [`65c1fe5`](https://github.com/radoslavirha/iot-miniservers/commit/65c1fe562d00df566d0e725d66719ef6b235b212) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Fix uppercase filename

## 0.1.1

### Patch Changes

- [`4946c10`](https://github.com/radoslavirha/iot-miniservers/commit/4946c10b61b1897fbb8180ddb973b8cdd297eeb4) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Exclude config files in .dockerignore

- [`7cf8461`](https://github.com/radoslavirha/iot-miniservers/commit/7cf8461fad895a2d5d5206c3ce79fc6f9e8ff9b1) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Include test.json file for tests

## 0.1.0

### Minor Changes

- [`57e9acd`](https://github.com/radoslavirha/iot-miniservers/commit/57e9acde2e4620a8cc603af6a710ddd7bbffd449) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Updated API to include data sources
