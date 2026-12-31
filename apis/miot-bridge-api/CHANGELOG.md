# miot-bridge

## 0.34.6

### Patch Changes

- [#698](https://github.com/radoslavirha/homelab-apps/pull/698) [`9572268`](https://github.com/radoslavirha/homelab-apps/commit/95722680745506182864624aabc2512ac40c46f9) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The image no longer holds `node-pg-migrate` and `pg`, which neither app uses.

## 0.34.5

### Patch Changes

- [#697](https://github.com/radoslavirha/homelab-apps/pull/697) [`c547bd4`](https://github.com/radoslavirha/homelab-apps/commit/c547bd4d98ce4400ccf5dafd7a7c84bebb2a042e) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The shared packages come from GitHub Packages instead of this repository, without a change in behaviour.

## 0.34.4

### Patch Changes

- [#683](https://github.com/radoslavirha/homelab-apps/pull/683) [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A 401 has the `WWW-Authenticate` header, and the log says why a caller was refused: `AUTH_REFUSED` with the methods, the reason and its detail, `AUTH_FORBIDDEN` with the subject and the required roles. `AuthenticationService` logs `AUTH_CONFIG` at start itself, through the app's `@radoslavirha/tsed-logger`, which is a peer now. `@Authenticate` takes at least one method, and `auth.verifications` counts a request once, also on a route with several methods.

- [#683](https://github.com/radoslavirha/homelab-apps/pull/683) [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The app stops at boot, naming the key, when a value under `auth` could never verify a token: an unknown algorithm or an empty list of them, `HS*` for a JWKS, a public key that does not fit its algorithm, a JWKS address that is not `http` or `https`, a `timeoutMs` above 2147483647, an empty `rolesClaim`.

- [#683](https://github.com/radoslavirha/homelab-apps/pull/683) [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `MeterInstruments` creates the instruments of a meter once per meter provider, so that metrics are recorded also when the first use comes before the SDK starts. `@opentelemetry/api` is only a peer of `@radoslavirha/otel` and `@radoslavirha/auth`: the app installs it.

- [#683](https://github.com/radoslavirha/homelab-apps/pull/683) [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Each migration engine has its own `events`, so `createMigrator()` takes no argument, and a missing migrations folder is a warning at boot in every app. `MigrationApplier` runs and logs migrations and reconcilers for the boot step and the command, and `PostgresSession` opens the database session of both. A run whose database goes away fails with the error of the migration and exit code 1.

- [#683](https://github.com/radoslavirha/homelab-apps/pull/683) [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The app stops at boot, naming the key, when an enabled signal under `otel` has an exporter address that is not `http` or `https`, or has no path: the exporters use the address as it is and add no `/v1/traces`. The address of a disabled signal is not checked.
- Updated dependencies [[`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a), [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a), [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a), [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a), [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a), [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a), [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a)]:
  - @radoslavirha/auth@0.7.0
  - @radoslavirha/tsed-auth@0.7.0
  - @radoslavirha/otel@0.8.0
  - @radoslavirha/tsed-migrations@0.5.0

## 0.34.3

### Patch Changes

- [#681](https://github.com/radoslavirha/homelab-apps/pull/681) [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456) Thanks [@radoslavirha](https://github.com/radoslavirha)! - An upstream call whose caller hung up is logged as the warning `Upstream HTTP request aborted`, and its error is passed on untranslated. Before, it was logged as a failure and became a 502 that said the external API could not be reached.

- [#681](https://github.com/radoslavirha/homelab-apps/pull/681) [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A crash ends the process with exit code 1, also when stopping the platform or flushing the telemetry fails or takes longer than 10 seconds. Before, a stop that failed called the crash handler again without end, and a crash ended with exit code 0.

- [#681](https://github.com/radoslavirha/homelab-apps/pull/681) [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `timeout.ms` has to be at least 1, and `timeout.ms` and `retry.backoffMs` at most 2147483647. A timeout of 0 refused every call, and Node fires a longer timer at once, so no such value ever worked.

- [#681](https://github.com/radoslavirha/homelab-apps/pull/681) [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The logged address of an upstream call has no query any more. Parameters written into the path are logged under `query` with the others and masked by the same `redactPaths`, so a credential in the path no longer reaches the log.
- Updated dependencies [[`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456), [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456), [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456), [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456), [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456), [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456)]:
  - @radoslavirha/tsed-http-provider@0.5.0
  - @radoslavirha/tsed-health@0.6.0

## 0.34.2

### Patch Changes

- [#678](https://github.com/radoslavirha/homelab-apps/pull/678) [`32d63b4`](https://github.com/radoslavirha/homelab-apps/commit/32d63b4db7835bcbc5cd0be91af1db1fec1e1807) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Remove dependencies that nothing in the app uses, among them `compression`, `cookie-parser` and `@tsed/platform-cache`. The apps behave as before.

- [#677](https://github.com/radoslavirha/homelab-apps/pull/677) [`064d4f4`](https://github.com/radoslavirha/homelab-apps/commit/064d4f45b6717d02008a8c7f0fc2d8f15f7b9fad) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `typescript` and `@radoslavirha/config-typescript` are dev dependencies, so the images no longer contain the TypeScript compiler.
- Updated dependencies [[`064d4f4`](https://github.com/radoslavirha/homelab-apps/commit/064d4f45b6717d02008a8c7f0fc2d8f15f7b9fad), [`32d63b4`](https://github.com/radoslavirha/homelab-apps/commit/32d63b4db7835bcbc5cd0be91af1db1fec1e1807)]:
  - @radoslavirha/auth@0.6.4
  - @radoslavirha/miot-device@0.8.3
  - @radoslavirha/tsed-auth@0.6.0
  - @radoslavirha/tsed-health@0.5.1
  - @radoslavirha/tsed-http-provider@0.4.1
  - @radoslavirha/tsed-migrations@0.4.7

## 0.34.1

### Patch Changes

- [#631](https://github.com/radoslavirha/homelab-apps/pull/631) [`414dc12`](https://github.com/radoslavirha/homelab-apps/commit/414dc12fca63530fad6c46e61b8c634a2ac02be7) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Build with tsdown instead of SWC. Behaviour does not change. The image no longer holds `@swc/helpers`.
- Updated dependencies [[`43eedb6`](https://github.com/radoslavirha/homelab-apps/commit/43eedb649358fac536e45e660227bd1b51dc7abb), [`2dd7f45`](https://github.com/radoslavirha/homelab-apps/commit/2dd7f45d1ccf54f654e0f33df124d4f8217890b0), [`414dc12`](https://github.com/radoslavirha/homelab-apps/commit/414dc12fca63530fad6c46e61b8c634a2ac02be7), [`ce2d1e5`](https://github.com/radoslavirha/homelab-apps/commit/ce2d1e57ce1c1534b6db5902dfc7c60f22310343)]:
  - @radoslavirha/tsed-health@0.5.0
  - @radoslavirha/tsed-http-provider@0.4.0
  - @radoslavirha/tsed-migrations@0.4.6
  - @radoslavirha/tsed-auth@0.5.6

## 0.34.0

### Minor Changes

- [#608](https://github.com/radoslavirha/homelab-apps/pull/608) [`55de346`](https://github.com/radoslavirha/homelab-apps/commit/55de346a0f0a61dcb15e61bfa2259afed624c656) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `POST /command` and `POST /command/raw` answer 400 to a request without a body, where they failed with 500, and OpenAPI marks the body as required.

- [#608](https://github.com/radoslavirha/homelab-apps/pull/608) [`55de346`](https://github.com/radoslavirha/homelab-apps/commit/55de346a0f0a61dcb15e61bfa2259afed624c656) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Every error is answered with the same JSON object (`name`, `message`, `status`, `errors`), with `@radoslavirha/tsed-platform` 8.0.0. Without `errorDetails` an unexpected error answers name and message of its status, such as `INTERNAL_SERVER_ERROR`, instead of the text `InternalServerError`. A client that disconnects before the answer is finished is logged as `Request aborted` at `warn`.

### Patch Changes

- [#608](https://github.com/radoslavirha/homelab-apps/pull/608) [`55de346`](https://github.com/radoslavirha/homelab-apps/commit/55de346a0f0a61dcb15e61bfa2259afed624c656) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The 400 for a missing request body, or one that is not valid JSON, says what is wrong with it.

- [#620](https://github.com/radoslavirha/homelab-apps/pull/620) [`7cc4a60`](https://github.com/radoslavirha/homelab-apps/commit/7cc4a601f8dc1c059538c94ede84b2386a2a7da8) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A crash by a value that is not an `Error`, such as `Promise.reject()`, is logged with that value. Before, the log held a `TypeError` of the crash handler, or no message at all.

- [#589](https://github.com/radoslavirha/homelab-apps/pull/589) [`96e6bec`](https://github.com/radoslavirha/homelab-apps/commit/96e6becfed8dd766c7c35109aca23abc7c8300bf) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update `@radoslavirha/tsed-swagger` to 9.2.4. Swagger UI shows the "Select a definition" dropdown when an API has more than one document: in `miot-bridge-api` you can switch between `api` and `commands`.

- [#612](https://github.com/radoslavirha/homelab-apps/pull/612) [`8fa335e`](https://github.com/radoslavirha/homelab-apps/commit/8fa335e4f4a2c6688233ec37777c893181aea42f) Thanks [@radoslavirha](https://github.com/radoslavirha)! - An error answer takes nothing from the answer of an upstream, with `@radoslavirha/tsed-platform` 8.0.2. An unexpected error of an HTTP client was answered with the upstream's status and headers and is a 500 now: in `knowledge-base-api`, a 401 or 403 of GitHub for a write became one of the API. An HTTP exception keeps its own name, `errors` and headers when another error caused it.
- Updated dependencies [[`7cc4a60`](https://github.com/radoslavirha/homelab-apps/commit/7cc4a601f8dc1c059538c94ede84b2386a2a7da8), [`7486539`](https://github.com/radoslavirha/homelab-apps/commit/7486539824fb63f8fbe9663d14a7f80777c2ce10), [`7cc4a60`](https://github.com/radoslavirha/homelab-apps/commit/7cc4a601f8dc1c059538c94ede84b2386a2a7da8), [`55de346`](https://github.com/radoslavirha/homelab-apps/commit/55de346a0f0a61dcb15e61bfa2259afed624c656), [`96e6bec`](https://github.com/radoslavirha/homelab-apps/commit/96e6becfed8dd766c7c35109aca23abc7c8300bf)]:
  - @radoslavirha/tsed-health@0.4.0
  - @radoslavirha/tsed-http-provider@0.3.1
  - @radoslavirha/tsed-migrations@0.4.5
  - @radoslavirha/auth@0.6.3
  - @radoslavirha/miot-device@0.8.2
  - @radoslavirha/otel@0.7.4
  - @radoslavirha/tsed-auth@0.5.5

## 0.33.2

### Patch Changes

- [#603](https://github.com/radoslavirha/homelab-apps/pull/603) [`b9e1ddd`](https://github.com/radoslavirha/homelab-apps/commit/b9e1dddb5a137da26daa2df95c9a001fd94347cb) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Publish every property change. One seen in a poll tick without a trace never left the service, kept the shutdown waiting until its hard deadline, and stopped the service from subscribing again after a reconnect. The shutdown also finishes when the broker connection is gone.
- Updated dependencies [[`b9e1ddd`](https://github.com/radoslavirha/homelab-apps/commit/b9e1dddb5a137da26daa2df95c9a001fd94347cb)]:
  - @radoslavirha/otel@0.7.3

## 0.33.1

### Patch Changes

- [#578](https://github.com/radoslavirha/homelab-apps/pull/578) [`2b4ef40`](https://github.com/radoslavirha/homelab-apps/commit/2b4ef40a880e7fb8c8c1af9dbcd5b6ad7a3629a7) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - `POST /command` and `POST /command/raw` answer a successful `SET_PROPERTY` with the value that was set, instead of an empty body.
- Updated dependencies [[`e323180`](https://github.com/radoslavirha/homelab-apps/commit/e323180e678a80f76e9b7267f12f409b68182edf), [`7023f47`](https://github.com/radoslavirha/homelab-apps/commit/7023f47fcd065127c341a762d5bbc26757aa5051)]:
  - @radoslavirha/tsed-http-provider@0.3.0
  - @radoslavirha/tsed-health@0.3.11

## 0.33.0

### Minor Changes

- [#591](https://github.com/radoslavirha/homelab-apps/pull/591) [`6c7619e`](https://github.com/radoslavirha/homelab-apps/commit/6c7619e5694e1f416971a12b3b29ea55cd2f9dfe) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update the toolkit-hub packages, among them `@radoslavirha/tsed-platform` 7.0.0 and `@radoslavirha/tsed-mongoose` 6.0.0, and axios 1.23.0. The new configuration key `errorDetails` (default `false`) puts message and stack into every error answer. Without it an unexpected error answers only `InternalServerError`, in local runs too. An error named `MongooseError` or `MongoError` answers 500 instead of 400, validation errors no longer repeat the rejected value, and an error in a log line gives name, message and stack only. `mongodb.enabled` is now required where MongoDB is configured.

### Patch Changes

- [#595](https://github.com/radoslavirha/homelab-apps/pull/595) [`81d3e13`](https://github.com/radoslavirha/homelab-apps/commit/81d3e13ad8c8562a559b3c2ade956e47b40ac2a7) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The headers configured for an HTTP provider belong to its own origin: a redirect to another origin is followed without them.
- Updated dependencies [[`81d3e13`](https://github.com/radoslavirha/homelab-apps/commit/81d3e13ad8c8562a559b3c2ade956e47b40ac2a7), [`6c7619e`](https://github.com/radoslavirha/homelab-apps/commit/6c7619e5694e1f416971a12b3b29ea55cd2f9dfe)]:
  - @radoslavirha/tsed-http-provider@0.2.19
  - @radoslavirha/auth@0.6.2
  - @radoslavirha/miot-device@0.8.1
  - @radoslavirha/otel@0.7.2
  - @radoslavirha/tsed-auth@0.5.4
  - @radoslavirha/tsed-migrations@0.4.4

## 0.32.0

### Minor Changes

- [#565](https://github.com/radoslavirha/homelab-apps/pull/565) [`f51b699`](https://github.com/radoslavirha/homelab-apps/commit/f51b699f33e2f48acf5c02ab7807c43ea351c0c4) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Write routes now require the role `miot-bridge.admin`, like `/command`: `POST` and `DELETE` on `/devices`, `/devices/:deviceId/notifications` and `/model-property-overrides`, and `POST /devices/discover`. Callers without the role get `403`. `GET` routes are unchanged.

### Patch Changes

- [#564](https://github.com/radoslavirha/homelab-apps/pull/564) [`6856fa9`](https://github.com/radoslavirha/homelab-apps/commit/6856fa9988899964e0b6372f30ba39dfc5b24412) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Build the image on `gcr.io/distroless/nodejs24-debian13:nonroot`. The Debian 12 tag no longer gets updates.

## 0.31.4

### Patch Changes

- [#557](https://github.com/radoslavirha/homelab-apps/pull/557) [`37515c0`](https://github.com/radoslavirha/homelab-apps/commit/37515c0542daba84c3bea92463966ead77b1b76c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies: the latest toolkit-hub packages, Ts.ED 8.53.2, mongoose 9.13.6 (security), OpenTelemetry JS 3.2 / 0.303, axios 1.22.0, jose 6.3.1, mqtt 5.18.1, `@modelcontextprotocol/server` 2.6.0, react-router-dom 7.18.8, vite 8.4.5 and other patch and minor releases. The refreshed lockfile also brings the fixed versions of hono, ws, cross-spawn and glob.
- Updated dependencies [[`37515c0`](https://github.com/radoslavirha/homelab-apps/commit/37515c0542daba84c3bea92463966ead77b1b76c)]:
  - @radoslavirha/auth@0.6.1
  - @radoslavirha/otel@0.7.1
  - @radoslavirha/tsed-auth@0.5.3
  - @radoslavirha/tsed-health@0.3.10
  - @radoslavirha/tsed-http-provider@0.2.18
  - @radoslavirha/tsed-migrations@0.4.3

## 0.31.3

### Patch Changes

- [#529](https://github.com/radoslavirha/homelab-apps/pull/529) [`cdd1962`](https://github.com/radoslavirha/homelab-apps/commit/cdd1962ec364da4064510ae0d96a58cd3eae0218) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Bump toolkit-hub packages to their latest releases: `@radoslavirha/tsed-logger` 0.8.2 (the logged error response body no longer carries the request query string), `@radoslavirha/tsed-configuration` 0.11.5, `@radoslavirha/tsed-platform` 6.0.11 and `@radoslavirha/tsed-swagger` 9.1.26.
- Updated dependencies [[`2e3439a`](https://github.com/radoslavirha/homelab-apps/commit/2e3439a305e020417a04d2c3fc224bf2b14075fe), [`cdd1962`](https://github.com/radoslavirha/homelab-apps/commit/cdd1962ec364da4064510ae0d96a58cd3eae0218)]:
  - @radoslavirha/auth@0.6.0
  - @radoslavirha/tsed-auth@0.5.2
  - @radoslavirha/tsed-http-provider@0.2.17
  - @radoslavirha/tsed-migrations@0.4.2

## 0.31.2

### Patch Changes

- [#497](https://github.com/radoslavirha/homelab-apps/pull/497) [`f749745`](https://github.com/radoslavirha/homelab-apps/commit/f7497451b918bef6acab8588d2fbedd7e562505a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Tests run against MongoDB 8.2 (the production major) through the shared `@radoslavirha/config-vitest/mongo-setup` global setup instead of `@tsed/testcontainers-mongo`'s `mongo:6.0.1`.
- Updated dependencies [[`f749745`](https://github.com/radoslavirha/homelab-apps/commit/f7497451b918bef6acab8588d2fbedd7e562505a)]:
  - @radoslavirha/tsed-health@0.3.9
  - @radoslavirha/tsed-migrations@0.4.1

## 0.31.1

### Patch Changes

- [#495](https://github.com/radoslavirha/homelab-apps/pull/495) [`6a9bd08`](https://github.com/radoslavirha/homelab-apps/commit/6a9bd08401427a0cf6301770c3d437b0938c96f3) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Add `umzug` to dependencies so the production image can load the MongoDB migrator from `@radoslavirha/tsed-migrations` (0.31.0 crash-looped with `ERR_MODULE_NOT_FOUND: Cannot find package 'umzug'`).

- [#495](https://github.com/radoslavirha/homelab-apps/pull/495) [`6a9bd08`](https://github.com/radoslavirha/homelab-apps/commit/6a9bd08401427a0cf6301770c3d437b0938c96f3) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Bump toolkit-hub packages to their latest releases: `@radoslavirha/tsed-platform` 6.0.9 (Ts.ED TRACE/DEBUG lines are dropped from the logger bridge), `@radoslavirha/tsed-mongoose` 5.1.6, `@radoslavirha/tsed-configuration` 0.11.4, `@radoslavirha/tsed-swagger` 9.1.24, and `@radoslavirha/config-vitest` 0.6.0 for tests.
- Updated dependencies [[`6a9bd08`](https://github.com/radoslavirha/homelab-apps/commit/6a9bd08401427a0cf6301770c3d437b0938c96f3)]:
  - @radoslavirha/tsed-auth@0.5.1

## 0.31.0

### Minor Changes

- [#493](https://github.com/radoslavirha/homelab-apps/pull/493) [`29006fd`](https://github.com/radoslavirha/homelab-apps/commit/29006fd481c271364e2eeb5355b6913ed1d85b6d) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Add database migrations: a `migrate up` command (`dist/cli.js`) and a boot step that applies pending MongoDB migrations (`migrations.mode`: `APPLY` default, `VERIFY`). No migrations yet.

### Patch Changes

- Updated dependencies [[`29006fd`](https://github.com/radoslavirha/homelab-apps/commit/29006fd481c271364e2eeb5355b6913ed1d85b6d), [`29006fd`](https://github.com/radoslavirha/homelab-apps/commit/29006fd481c271364e2eeb5355b6913ed1d85b6d)]:
  - @radoslavirha/tsed-migrations@0.4.0

## 0.30.13

### Patch Changes

- [`391df4b`](https://github.com/radoslavirha/homelab-apps/commit/391df4bb048c940e4b28d1d649d3e656f6b18696) Thanks [@radoslavirha](https://github.com/radoslavirha)! - READMEs carry YAML frontmatter: `type`, `description`, `tags` and `component`.

## 0.30.12

### Patch Changes

- [#461](https://github.com/radoslavirha/homelab-apps/pull/461) [`7280b6e`](https://github.com/radoslavirha/homelab-apps/commit/7280b6eaa983e16263ebe31a6fd29674379878ca) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Internal: helpers moved from exported functions into classes, and callers moved to the class-based `@radoslavirha/auth` / `@radoslavirha/tsed-auth` API. No behaviour change.

- [#460](https://github.com/radoslavirha/homelab-apps/pull/460) [`bbc2b11`](https://github.com/radoslavirha/homelab-apps/commit/bbc2b11a79f42c9f5cfbbe16797b2a53c93331ef) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update `@radoslavirha/tsed-logger` to 0.8.0, `config-typescript` to 1.2.0, `config-vitest` to 0.5.0, `tsed-common` to 0.7.4, `tsed-platform` to 6.0.7, `tsed-configuration` to 0.11.2, `tsed-swagger` to 9.1.22 and `tsed-mongoose` to 5.1.5. Ts.ED packages now build with decorator metadata (`design:paramtypes`), and specs compile with Vite's Oxc transform instead of SWC. knowledge-base-api's `LoggerProvider` passes its `metaProvider` inside the single `Logger` options object.

- [#461](https://github.com/radoslavirha/homelab-apps/pull/461) [`7280b6e`](https://github.com/radoslavirha/homelab-apps/commit/7280b6eaa983e16263ebe31a6fd29674379878ca) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update toolkit-hub: `tsed-configuration` 0.11.3, `tsed-logger` 0.8.1, `tsed-platform` 6.0.8, `tsed-swagger` 9.1.23.
- Updated dependencies [[`7280b6e`](https://github.com/radoslavirha/homelab-apps/commit/7280b6eaa983e16263ebe31a6fd29674379878ca), [`7280b6e`](https://github.com/radoslavirha/homelab-apps/commit/7280b6eaa983e16263ebe31a6fd29674379878ca), [`bbc2b11`](https://github.com/radoslavirha/homelab-apps/commit/bbc2b11a79f42c9f5cfbbe16797b2a53c93331ef), [`7280b6e`](https://github.com/radoslavirha/homelab-apps/commit/7280b6eaa983e16263ebe31a6fd29674379878ca), [`bbc2b11`](https://github.com/radoslavirha/homelab-apps/commit/bbc2b11a79f42c9f5cfbbe16797b2a53c93331ef)]:
  - @radoslavirha/auth@0.5.0
  - @radoslavirha/tsed-auth@0.5.0
  - @radoslavirha/tsed-health@0.3.8
  - @radoslavirha/tsed-http-provider@0.2.16

## 0.30.11

### Patch Changes

- [#452](https://github.com/radoslavirha/homelab-apps/pull/452) [`2c01cef`](https://github.com/radoslavirha/homelab-apps/commit/2c01cef22a41cb1d4ef47374510d15ec2e2a9fa2) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update `@radoslavirha/tsed-configuration` to 0.11.1, `@radoslavirha/tsed-platform` to 6.0.6 and `@radoslavirha/tsed-swagger` to 9.1.21. In `CONFIGURATION.md`, every nested object, union and union variant is now its own closed `<details>` block, indented under its parent, and a union is printed in full wherever it occurs instead of pointing back to an earlier copy.
- Updated dependencies [[`2c01cef`](https://github.com/radoslavirha/homelab-apps/commit/2c01cef22a41cb1d4ef47374510d15ec2e2a9fa2)]:
  - @radoslavirha/tsed-auth@0.4.3

## 0.30.10

### Patch Changes

- [`d4e8f21`](https://github.com/radoslavirha/homelab-apps/commit/d4e8f210912ac3b2fcbe40ed8b3cbbf0db0d6b2b) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update `@radoslavirha/tsed-configuration` to 0.11.0, `@radoslavirha/tsed-platform` to 6.0.5 and `@radoslavirha/tsed-swagger` to 9.1.20. `CONFIGURATION.md` now collapses alternative configurations and per-entry blocks (e.g. each `externalApis` entry) into `<details>` sections.
- Updated dependencies [[`d4e8f21`](https://github.com/radoslavirha/homelab-apps/commit/d4e8f210912ac3b2fcbe40ed8b3cbbf0db0d6b2b)]:
  - @radoslavirha/tsed-auth@0.4.2

## 0.30.9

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

## 0.30.8

### Patch Changes

- [#410](https://github.com/radoslavirha/homelab-apps/pull/410) [`53306ab`](https://github.com/radoslavirha/homelab-apps/commit/53306ab9f69a5210f197feda9065f363a7935011) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Keep reconnecting to the MQTT broker after it refuses a CONNACK (e.g. while it restarts) instead of staying off MQTT until the pod is restarted.

## 0.30.7

### Patch Changes

- Updated dependencies [[`0c4b327`](https://github.com/radoslavirha/homelab-apps/commit/0c4b3276fcf804b8f90ec09616c66d326dc10410)]:
  - @radoslavirha/auth@0.4.0
  - @radoslavirha/tsed-auth@0.4.0

## 0.30.6

### Patch Changes

- [#428](https://github.com/radoslavirha/homelab-apps/pull/428) [`c91bc3a`](https://github.com/radoslavirha/homelab-apps/commit/c91bc3aebde84e28c011adb26d958d4a127a59ce) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `mqtt.notifications.publishIntervalMs` defaults to 3000 instead of 1500, because Loxone processes only the newest message per 2 s and 1500 still lost messages.

## 0.30.5

### Patch Changes

- [#421](https://github.com/radoslavirha/homelab-apps/pull/421) [`07454df`](https://github.com/radoslavirha/homelab-apps/commit/07454df2bb1d994cd01f205abe5f28706daf600f) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Notifications wait in the queue while the MQTT client is offline and stay paced after a reconnect, instead of being flushed together as a burst that Loxone partly loses.

## 0.30.4

### Patch Changes

- [#419](https://github.com/radoslavirha/homelab-apps/pull/419) [`bca98b0`](https://github.com/radoslavirha/homelab-apps/commit/bca98b0ae02e905d557ed35896cfeb7bae54d2aa) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Notifications are published one at a time, at least `mqtt.notifications.publishIntervalMs` apart (default 1500), so a burst no longer loses values in Loxone.
- Updated dependencies [[`7b3d6bb`](https://github.com/radoslavirha/homelab-apps/commit/7b3d6bb2d9895c4dd7136b6391fb51f588b39247)]:
  - @radoslavirha/tsed-http-provider@0.2.14

## 0.30.3

### Patch Changes

- Updated dependencies []:
  - @radoslavirha/tsed-http-provider@0.2.13
  - @radoslavirha/tsed-health@0.3.6

## 0.30.2

### Patch Changes

- Updated dependencies []:
  - @radoslavirha/tsed-http-provider@0.2.12
  - @radoslavirha/tsed-health@0.3.5

## 0.30.1

### Patch Changes

- Updated dependencies []:
  - @radoslavirha/tsed-http-provider@0.2.11

## 0.30.0

### Minor Changes

- [#351](https://github.com/radoslavirha/homelab-apps/pull/351) [`0bad63d`](https://github.com/radoslavirha/homelab-apps/commit/0bad63df1729524d08a3f4418cacb048117a6a71) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Stop commands timing out on a stale stamp: the device clock is tracked by time instead of counted per call, and a new device instance handshakes on its first command. `stamp` and `stampUpdatedAt` are removed from the device record, the `/devices` responses and the default `redactPaths`; documents registered earlier keep the two fields in MongoDB, unread. This removes the 10 s timeout plus re-handshake that hit polling every few minutes and the first command after every restart. The `miot action` span now carries the device's answer (`miot.action.result`, and its code on `rpc.response.status_code`).

### Patch Changes

- Updated dependencies [[`0bad63d`](https://github.com/radoslavirha/homelab-apps/commit/0bad63df1729524d08a3f4418cacb048117a6a71)]:
  - @radoslavirha/miot-device@0.8.0

## 0.29.3

### Patch Changes

- [#335](https://github.com/radoslavirha/homelab-apps/pull/335) [`23f8309`](https://github.com/radoslavirha/homelab-apps/commit/23f83092e3fad2014c778d368c0b3ba1d37b9083) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Properties and actions that repeat a type within one service are no longer overwritten in the simplified spec; they are keyed with their iid appended (e.g. `switch:mode-2`, `switch:mode-6`), so devices with such repeats get new command keys.
- Updated dependencies []:
  - @radoslavirha/tsed-health@0.3.4

## 0.29.2

### Patch Changes

- [#338](https://github.com/radoslavirha/homelab-apps/pull/338) [`0accb0e`](https://github.com/radoslavirha/homelab-apps/commit/0accb0ec2d569606d179772fa0ae8b0a297cb4ad) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Ship the previous release's changes. That release was tagged, but its run failed before any image was built (`mcp/knowledge-base` had no `deploy.json`), so it was never deployed.

## 0.29.1

### Patch Changes

- [`099d0cd`](https://github.com/radoslavirha/homelab-apps/commit/099d0cd52cbb08f3bc850569b2fd5e6ab9b31f4b) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update packages
- Updated dependencies [[`20c61e5`](https://github.com/radoslavirha/homelab-apps/commit/20c61e558621cba57a2b2ae95d902d44ac35baab), [`099d0cd`](https://github.com/radoslavirha/homelab-apps/commit/099d0cd52cbb08f3bc850569b2fd5e6ab9b31f4b)]:
  - @radoslavirha/auth@0.3.0
  - @radoslavirha/miot-device@0.7.3
  - @radoslavirha/otel@0.6.5
  - @radoslavirha/tsed-auth@0.3.1
  - @radoslavirha/tsed-health@0.3.3
  - @radoslavirha/tsed-http-provider@0.2.10

## 0.29.0

### Minor Changes

- [#319](https://github.com/radoslavirha/homelab-apps/pull/319) [`fe0d6e2`](https://github.com/radoslavirha/homelab-apps/commit/fe0d6e2430d605a40afe8f86ed87656e9d1c6c45) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Remove the local JSON file storage: MongoDB is the only storage. The `mongodb` config block is now required and must set `enabled: true`, so a missing or disabled block fails at boot. `cachePath` is ignored if still set.

### Patch Changes

- [#315](https://github.com/radoslavirha/homelab-apps/pull/315) [`eb26fb9`](https://github.com/radoslavirha/homelab-apps/commit/eb26fb94b14618175a2439ae3644bacd5808867e) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Add a spec for every mapper, service and file repository that lacked one, and lint against `new` providers in tests (no runtime change).

## 0.28.2

### Patch Changes

- [#298](https://github.com/radoslavirha/homelab-apps/pull/298) [`cd19ebf`](https://github.com/radoslavirha/homelab-apps/commit/cd19ebfad35eaee8b0ee26d6b612a043389046f9) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - POST /devices and POST /devices/discover now reject a device token that is not 32 hex characters with 400 instead of registering a device that can never be controlled.

- [#304](https://github.com/radoslavirha/homelab-apps/pull/304) [`d5b67cb`](https://github.com/radoslavirha/homelab-apps/commit/d5b67cb7293177913233282fcac87de11563b933) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Read the miot-spec /instances envelope through a DTO class and choose the newest instance in DeviceDiscoveryService; no behaviour change.

- [#305](https://github.com/radoslavirha/homelab-apps/pull/305) [`04060aa`](https://github.com/radoslavirha/homelab-apps/commit/04060aa63618dfca2f24053b4ac1b6907b800d0a) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - OpenAPI now declares the error responses each route raises, with their exception class body.
- Updated dependencies [[`d5b67cb`](https://github.com/radoslavirha/homelab-apps/commit/d5b67cb7293177913233282fcac87de11563b933), [`d5b67cb`](https://github.com/radoslavirha/homelab-apps/commit/d5b67cb7293177913233282fcac87de11563b933), [`d5b67cb`](https://github.com/radoslavirha/homelab-apps/commit/d5b67cb7293177913233282fcac87de11563b933), [`6bd3255`](https://github.com/radoslavirha/homelab-apps/commit/6bd32558bf2a34f2e3160a799d2618c3961853b5)]:
  - @radoslavirha/auth@0.2.2
  - @radoslavirha/tsed-auth@0.3.0
  - @radoslavirha/tsed-http-provider@0.2.9

## 0.28.1

### Patch Changes

- [#252](https://github.com/radoslavirha/homelab-apps/pull/252) [`bf559d4`](https://github.com/radoslavirha/homelab-apps/commit/bf559d45cd146fee988b8dc5f4d5927befda3c9e) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Devices with repeated service types (e.g. multi-gang switches) keep every channel addressable: repeated types are keyed with their siid (`switch-2:on`, `switch-3:on`); stored subscriptions using the old colliding key (`switch:on`) no longer resolve.

- [#257](https://github.com/radoslavirha/homelab-apps/pull/257) [`d099497`](https://github.com/radoslavirha/homelab-apps/commit/d0994979156ad7720f4def173f8079581e2a453e) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Ignore MQTT command topics whose device id is only partly numeric instead of running the command against the numeric prefix.

- [#288](https://github.com/radoslavirha/homelab-apps/pull/288) [`cd0d460`](https://github.com/radoslavirha/homelab-apps/commit/cd0d46050515f875e49eade8440cb434f5696e87) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Request validation is now strict: `null` or wrongly typed values (e.g. `{"deviceId": "442"}`) are rejected with 400 instead of being coerced.

- [#272](https://github.com/radoslavirha/homelab-apps/pull/272) [`bd5d598`](https://github.com/radoslavirha/homelab-apps/commit/bd5d598ad86518e574f50eb911a6a66fdb45d19f) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Devices whose MIoT spec has `float` properties (e.g. temperature/humidity sensors) can be registered instead of failing with 500.

- [#273](https://github.com/radoslavirha/homelab-apps/pull/273) [`1f8ee1b`](https://github.com/radoslavirha/homelab-apps/commit/1f8ee1b2795bb0487aead2be69bb7f8d5b4c6439) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Re-subscribing to a property right after unsubscribing during an in-flight poll now publishes its current value instead of nothing.

- [#294](https://github.com/radoslavirha/homelab-apps/pull/294) [`e2b6571`](https://github.com/radoslavirha/homelab-apps/commit/e2b6571f3b7b4e0d6c8611b5d7a20baa5db8584c) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Registering a device with a model unknown to miot-spec.org now answers 400 instead of 500.
- Updated dependencies [[`baf24d8`](https://github.com/radoslavirha/homelab-apps/commit/baf24d81cb7d9b33bd15c6705592c39d5322e857), [`5279db2`](https://github.com/radoslavirha/homelab-apps/commit/5279db293debf77c521795a30e8ca5cb085990ec), [`bc14ed5`](https://github.com/radoslavirha/homelab-apps/commit/bc14ed5c75e154089fd6ff05a5e84be73ca4da9e), [`d67638d`](https://github.com/radoslavirha/homelab-apps/commit/d67638d551c197e7a380e65cca20c2d4e468626c), [`5ca23a4`](https://github.com/radoslavirha/homelab-apps/commit/5ca23a41bec2e6e382038ff332de3a5ac04e5bf7)]:
  - @radoslavirha/miot-device@0.7.2
  - @radoslavirha/otel@0.6.4
  - @radoslavirha/tsed-http-provider@0.2.8
  - @radoslavirha/tsed-health@0.3.2

## 0.28.0

### Minor Changes

- [#200](https://github.com/radoslavirha/homelab-apps/pull/200) [`65df6eb`](https://github.com/radoslavirha/homelab-apps/commit/65df6eb04ccc3334bfe339fa3d9a2e21d8c73405) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Removed `GET /command` and `GET /command/raw`. Use `POST /command` and `POST /command/raw` with a JSON body, which keeps numeric and boolean values typed.

- [#161](https://github.com/radoslavirha/homelab-apps/pull/161) [`c902a21`](https://github.com/radoslavirha/homelab-apps/commit/c902a2105a268a7effb47bb1e1fe1865c6b1067a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Remove the outbound HTTP notification transport. Property-change notifications are now published over MQTT only, and controllers talk to the bridge over REST and MQTT. UDP is used solely for the MIoT protocol to the devices.
  
  The `http.notifications` config key is no longer read. A config that still carries it keeps booting — the key is ignored — so the ConfigMap can be cleaned up after the rollout.

### Patch Changes

- [#133](https://github.com/radoslavirha/homelab-apps/pull/133) [`be42db9`](https://github.com/radoslavirha/homelab-apps/commit/be42db96da55c7329188745ff4db447a56565c89) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Deleting a device now drops its pooled MiotDevice, so re-registering it with a new address or token no longer keeps talking to the old one.

- [#146](https://github.com/radoslavirha/homelab-apps/pull/146) [`a72cd59`](https://github.com/radoslavirha/homelab-apps/commit/a72cd59856d88d33dab3ff09d5cd91f2febd9a41) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Re-subscribing to the same device property no longer creates duplicate notification rows, and deleting one row no longer stops polling while another remains.

- [#193](https://github.com/radoslavirha/homelab-apps/pull/193) [`9a79cc4`](https://github.com/radoslavirha/homelab-apps/commit/9a79cc4da9cdb343560533a588f1cb4a2a64d2f1) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Requests with a malformed MongoDB `:id` now return 404 instead of an unhandled `CastError`.

- [#159](https://github.com/radoslavirha/homelab-apps/pull/159) [`d0b1731`](https://github.com/radoslavirha/homelab-apps/commit/d0b17310bf96face16ca107cabe158ace807c632) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Abort outbound HTTP notification POSTs after 10 seconds so an unresponsive sink no longer leaks pending requests.

- [#170](https://github.com/radoslavirha/homelab-apps/pull/170) [`d68747a`](https://github.com/radoslavirha/homelab-apps/commit/d68747af8585fd81f59eac5101d0bb3c150eff81) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Redact device `token` and `stamp` from the request logger's request/response bodies so MIoT device tokens no longer reach the logs.

- [#187](https://github.com/radoslavirha/homelab-apps/pull/187) [`8d8b477`](https://github.com/radoslavirha/homelab-apps/commit/8d8b4779c13b7ff3fab2b66402692a1d70aadc3d) Thanks [@radoslavirha](https://github.com/radoslavirha)! - SetProperty now works for bool and ranged-number properties instead of being rejected with an empty allowed-values list.

- [#201](https://github.com/radoslavirha/homelab-apps/pull/201) [`27eddb9`](https://github.com/radoslavirha/homelab-apps/commit/27eddb99854e1ac03047bd4bf8934bb2085d98ca) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Refuse subscribing to write-only properties (400) instead of accepting them and warning on every poll tick.

- [#224](https://github.com/radoslavirha/homelab-apps/pull/224) [`31296cd`](https://github.com/radoslavirha/homelab-apps/commit/31296cd56718f1552c03cbfce82f193b4bb12ac1) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Retained MQTT command messages are no longer re-executed on every startup and broker reconnect.

- [`824756b`](https://github.com/radoslavirha/homelab-apps/commit/824756b4d472000c8654370be46e29dba41be49c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies

- [#193](https://github.com/radoslavirha/homelab-apps/pull/193) [`58c1b77`](https://github.com/radoslavirha/homelab-apps/commit/58c1b7767ac0c07a9535ee40abdf57a6872da255) Thanks [@radoslavirha](https://github.com/radoslavirha)! - MQTT command payloads are validated with a Zod schema instead of the Ts.ED `JSONSchemaValidator`. Accepted payloads are unchanged; the `error: Validation failed.` response now lists Zod issues instead of AJV errors.
- Updated dependencies [[`e296f11`](https://github.com/radoslavirha/homelab-apps/commit/e296f1179475e78ed692c932e4b63fd2ac9bea39), [`1ef4693`](https://github.com/radoslavirha/homelab-apps/commit/1ef4693ab5d0ce5c0e4ff95082372e2cb9f36dd8), [`1be7a0d`](https://github.com/radoslavirha/homelab-apps/commit/1be7a0d96854461f62c726e3de31c63d579341ae), [`cec1af1`](https://github.com/radoslavirha/homelab-apps/commit/cec1af19636fb4fcf5bb70b4e82a03a4cfb94f8d), [`37c509a`](https://github.com/radoslavirha/homelab-apps/commit/37c509af829b91561f12e8f9977155db8e9f2178), [`0a461a0`](https://github.com/radoslavirha/homelab-apps/commit/0a461a071568a6dec7294e4b8d99c1737909c35e), [`fb91de6`](https://github.com/radoslavirha/homelab-apps/commit/fb91de63e3153ea82048e1f3c2e0499163db3455), [`b63acb5`](https://github.com/radoslavirha/homelab-apps/commit/b63acb5585ae94c5b6bcdf09fe9477c9aef5e9e9), [`53a1549`](https://github.com/radoslavirha/homelab-apps/commit/53a1549541a1a47ef91f4978b12ffed5d6b22871), [`5b0afe3`](https://github.com/radoslavirha/homelab-apps/commit/5b0afe3c441136965e85847e5489a31d01459765), [`51ead60`](https://github.com/radoslavirha/homelab-apps/commit/51ead60f15ae873246c83aafe464fb46a3269945), [`d62060c`](https://github.com/radoslavirha/homelab-apps/commit/d62060cd2a3f4c4f6da4a02c0625772467560730), [`824756b`](https://github.com/radoslavirha/homelab-apps/commit/824756b4d472000c8654370be46e29dba41be49c)]:
  - @radoslavirha/miot-device@0.7.1
  - @radoslavirha/otel@0.6.3
  - @radoslavirha/tsed-health@0.3.1
  - @radoslavirha/tsed-http-provider@0.2.7
  - @radoslavirha/auth@0.2.1
  - @radoslavirha/tsed-auth@0.2.1

## 0.27.0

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

## 0.26.0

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

## 0.25.1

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

## 0.25.0

### Minor Changes

- [`5c05e0f`](https://github.com/radoslavirha/iot-miniservers/commit/5c05e0f4356127b1bfeb84bd72b291bec14e99a7) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Slim dockerfile

## 0.24.2

### Patch Changes

- Updated dependencies [[`d7e18b1`](https://github.com/radoslavirha/iot-miniservers/commit/d7e18b1b64e5af39e73a631f78698958f58f59c0)]:
  - @radoslavirha/tsed-http-provider@0.2.6

## 0.24.1

### Patch Changes

- [`df04cd6`](https://github.com/radoslavirha/iot-miniservers/commit/df04cd652d15b571b0cc4276ad73911763121fe8) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Log the `AUTH_CONFIG` boot summary (trusted issuers, audiences, no secrets) on startup, matching `qr-manager-api`. Previously these two apps enforced auth but gave no boot-time signal of what they'd accept.

## 0.24.0

### Minor Changes

- [#100](https://github.com/radoslavirha/iot-miniservers/pull/100) [`8eff9a3`](https://github.com/radoslavirha/iot-miniservers/commit/8eff9a3fc7c6aea685ad23d70158346f9c1903d6) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Require a verified caller on every REST route, and delete the UDP listener.
  
  **Breaking, in the sense that matters here:** the UDP command listener and the UDP notification
  transport are gone. `homelab` had already stopped exposing them — no `udpIngress`, no Service, no
  container UDP port, on the owner's word that they were never used — so this was a dead socket the
  application still opened, and deleting it closes the path for good rather than leaving it shut by a
  values file. The MIoT binary UDP client out to the Xiaomi devices is untouched; that is a client, not
  a listener, and it is the only UDP this service still speaks.
  
  All 16 REST routes now carry `@Authenticate(AuthMethod.Idp)`. No per-route ranking: separating "read
  the device registry" from "actuate a device" is authorization, and it waits for scopes rather than
  being approximated with two trust domains that verify identically.
  
  **The guard reaches HTTP only.** Commands also arrive on an MQTT subscription that never passes a
  controller — that identity belongs to the broker, and EMQX topic ACLs are `homelab` work. So this
  protects a human surface and a possible future UI; on its own it is not what stops an unauthorized
  device command.
  
  `DeviceNotificationsController` is guarded in its own right. Ts.ED's `UseAuth` decorates the class it
  sits on, and a child controller is a separate class — it inherits the path prefix and nothing else.
  
  Credential headers are no longer written to the log; that is now the `@radoslavirha/tsed-logger`
  default, so this service configures nothing.

### Patch Changes

- Updated dependencies [[`8eff9a3`](https://github.com/radoslavirha/iot-miniservers/commit/8eff9a3fc7c6aea685ad23d70158346f9c1903d6)]:
  - @radoslavirha/auth@0.2.0
  - @radoslavirha/tsed-auth@0.2.0
  - @radoslavirha/tsed-http-provider@0.2.5

## 0.23.2

### Patch Changes

- [`18ea446`](https://github.com/radoslavirha/iot-miniservers/commit/18ea4466d011bf23991f4da380bcf1bb2c2a9b61) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Make MQTT recovery observable and re-subscribe explicitly on every reconnect.
  
  `MqttClientProvider` used `once('connect')`, so only the very first connection was ever logged.
  After a broker roll the last line was "reconnecting" whether the client had recovered or was
  stuck retrying, which is why restarting the app looked like the only option. It now logs each
  reconnect distinctly, with the bootstrap promise still settling exactly once — the startup-failure
  counter is keyed off a separate flag so a live-connection error can never reach `client.end(true)`
  and kill a client that is merely between reconnects.
  
  `MqttListenerService` now issues its SUBSCRIBE on every `connect` event rather than once at
  startup. mqtt.js resubscribes on its own, but that rests on two library defaults nothing here
  asserts, and the failure mode is silent: the client stays connected, passes every probe, and
  receives no commands. SUBSCRIBE is idempotent, so this costs one packet per reconnect.
  
  Also fixes the test setup, which called `$onInit()` on top of the container's own call and so
  registered two `message` handlers — every command was being executed twice under test.

## 0.23.1

### Patch Changes

- Updated dependencies [[`ebe9612`](https://github.com/radoslavirha/iot-miniservers/commit/ebe9612aa7fe3263efb91f8488171aab4be7263b)]:
  - @radoslavirha/miot-device@0.7.0

## 0.23.0

### Minor Changes

- [`ea18069`](https://github.com/radoslavirha/iot-miniservers/commit/ea18069886553c2d3a21caf97662138b23645b08) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Fix model names and trace errors

## 0.22.6

### Patch Changes

- [`e1178c2`](https://github.com/radoslavirha/iot-miniservers/commit/e1178c221f404f28fdd956fb3cd61b009c65fd25) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Swagger enum update to lowercase

## 0.22.5

### Patch Changes

- [`8046bc5`](https://github.com/radoslavirha/iot-miniservers/commit/8046bc5e20911838609caef053f1a5d209c3cd82) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies
- Updated dependencies [[`8046bc5`](https://github.com/radoslavirha/iot-miniservers/commit/8046bc5e20911838609caef053f1a5d209c3cd82)]:
  - @radoslavirha/miot-device@0.6.2
  - @radoslavirha/otel@0.6.2
  - @radoslavirha/tsed-health@0.2.1
  - @radoslavirha/tsed-http-provider@0.2.4

## 0.22.4

### Patch Changes

- [#75](https://github.com/radoslavirha/iot-miniservers/pull/75) [`67cf7d6`](https://github.com/radoslavirha/iot-miniservers/commit/67cf7d6d1ad6d99c8afcfe42ef4101190d7e3276) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Rebuild and redeploy after the changesets v3 upgrade skipped three release cycles

## 0.22.3

### Patch Changes

- [`3d969d2`](https://github.com/radoslavirha/iot-miniservers/commit/3d969d2d51fa57ff9ac117e7520e836c698b94cf) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Fix changeset release

## 0.22.2

### Patch Changes

- [`ec7c551`](https://github.com/radoslavirha/iot-miniservers/commit/ec7c55100731d2ea1790b5f7785ea4f0b8f5efcc) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Fix changeset releases

## 0.22.1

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

- [`b14ef8c`](https://github.com/radoslavirha/iot-miniservers/commit/b14ef8cedc63a488bc7dbfb62791601135129443) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Use `@radoslavirha/utils` guards instead of hand-written ones in backend code.
  
  Every package here already depends on `@radoslavirha/utils`, but a number of call sites still
  wrote the check by hand: `!== undefined`, `typeof x === 'string'`, `typeof x === 'function'`,
  `Array.isArray(x)`. The toolkit ships type predicates for all of them, so the hand-written form is
  a second implementation of something the dependency already provides — and the place the
  difference shows is narrowing, which the predicates carry and an ad-hoc check only reproduces by
  accident.
  
  All raw guards in the packages that depend on `utils` are now replaced, so the repo is clean under
  the reuse rules adopted alongside this change. `ui/*` is out of scope — those bundles do not
  depend on `utils` — as are `health`, `resilience` and `tsed-resilience`, which do not either.
  
  Two of the replacements are not the obvious ones, and both would have been behaviour changes:
  
  - **`MiotTransport.callAction` keeps its explicit branches** rather than collapsing into
    `ArrayUtils.toArray`, which looks like a drop-in and is not: `toArray` maps `null` to `[]`, where
    the existing code wraps it as `[null]` and sends it to the device as an action argument.
  - **`resolveUrl` keeps its `=== ''` comparisons.** `CommonUtils.isEmpty` covers both cases in one
    call but returns a plain `boolean`, not a type predicate, so folding the two together would have
    dropped the narrowing that the following `ABSOLUTE_URL.test(url)` depends on.
  
  One site needed restructuring rather than substitution. In `attachRequestLogging`, TypeScript
  narrows `requestConfig` itself through `requestConfig?._logStartedAt === undefined` — a special
  rule for optional-chain comparisons that a user-defined predicate does not get. Hoisting the value
  to a local gives the narrowing something to attach to, and shortens the expression.
- Updated dependencies [[`b14ef8c`](https://github.com/radoslavirha/iot-miniservers/commit/b14ef8cedc63a488bc7dbfb62791601135129443), [`b14ef8c`](https://github.com/radoslavirha/iot-miniservers/commit/b14ef8cedc63a488bc7dbfb62791601135129443), [`b14ef8c`](https://github.com/radoslavirha/iot-miniservers/commit/b14ef8cedc63a488bc7dbfb62791601135129443)]:
  - @radoslavirha/miot-device@0.6.1
  - @radoslavirha/otel@0.6.1
  - @radoslavirha/tsed-http-provider@0.2.3

## 0.22.0

### Minor Changes

- [`55f6775`](https://github.com/radoslavirha/iot-miniservers/commit/55f6775ffe2760a78e86d72d7cd322ab67935dd6) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Surface _why_ a miIO call failed, and whose spec entry the device refused.

  ## The gap

  `miot-bridge-api` builds a miIO request from the device spec and sends it over UDP. When that came
  back refused, none of the reason survived the trip. miIO is JSON-RPC shaped — a rejection is a real
  response carrying `error: { code, message }` — and `MiotTransport` flattened it into
  `new Error('Device error -4004: ...')`, after which `MiotDevice.runWithFreshStamp` re-wrapped it a
  second time into `new Error('Operation failed after stamp refresh for device 1141132187: <that
message>')`. By the time `DeviceCommandService` caught it, the only machine-readable content was a
  substring. Instrumentation on top of that can say "the call failed" and nothing else.

  Worse, the case that matters most was not an error at all. A bulk `get_properties` returns a
  per-property `code` per result item, so a read of twelve properties where the device refuses three
  is a **successful** RPC call: green span, `job.run.items` = `success`, and
  `DevicePropertyPollerService` simply `continue`d past every non-zero code. That is the shape every
  refusal takes on the polling path, which is the dominant caller.

  ## The device is a blackbox and the published spec is incomplete

  `model-property-overrides` holds entries that are _not_ in the published spec but that the device is
  believed to know. So a refusal means one of three things — the override is wrong, the published spec
  is wrong, or the device genuinely does not implement it — and nothing recorded which.

  `SimplifiedMiotSpecV2Mapper` is the only place that can tell: it maps the published spec first and
  lets overrides `set()` over it, so an override reusing a published key **replaces** it and the
  merged map keeps no record of who won. `MiotProperty.source` is now stamped there, at insertion, and
  rides through to telemetry as `miot.property.source` = `spec` | `override`.

  ## `@radoslavirha/miot-device`

  New `MiotError`, carrying `kind`, `method`, `code` and `stampRefreshed`. Still no OpenTelemetry
  dependency — it is plain data the app maps onto attributes.

  - `kind` is `timeout` (silence), `device_error` (the device answered and refused) or
    `transport_error` (socket fault, failed send, empty or undecryptable response).
  - `code` is the miIO status code from _either_ wire position: `error.code` of the envelope, or the
    `code` of a result item. Both are the device saying "no, and here is why".
  - `MiotError.afterStampRefresh` replaces the `new Error(...)` in `runWithFreshStamp`, so the
    classification survives the retry. Messages are unchanged.
  - `runWithStamp` retries **every** failure behind a fresh handshake, including a `device_error` that
    can never succeed twice — a refused property costs a handshake plus a second round trip.
    Behaviour is unchanged here, but the failure now says so via `stampRefreshed`.

  ## Traces

  `withMiotCallSpan` now emits the span _and_ the metrics from one call, the same pairing as `runJob`.
  miIO is JSON-RPC over UDP, so the RPC conventions apply as they are — no `miot.error_code` was
  invented:

  | Attribute                           | Value                                                                                                 |
  | ----------------------------------- | ----------------------------------------------------------------------------------------------------- |
  | `rpc.system.name`                   | `jsonrpc` (`rpc.system` is deprecated)                                                                |
  | `rpc.method`                        | `get_properties` / `set_properties` / `action` / `handshake` (`rpc.service` is deprecated, folded in) |
  | `rpc.response.status_code`          | the miIO code **as a string** (`rpc.jsonrpc.error_code` is deprecated)                                |
  | `error.type`                        | `timeout` / `device_error` / `transport_error` / `rejected_locally` / `_OTHER`                        |
  | span status description             | the error message (`rpc.jsonrpc.error_message` is deprecated)                                         |
  | `miot.property.source`              | `spec` / `override`, on single-property calls                                                         |
  | `miot.stamp.refreshed`              | set when the failure survived a stamp-refresh retry                                                   |
  | `miot.property.rejected` / `.count` | which keys of a bulk read were refused                                                                |

  `error.type` is where the outcome taxonomy lives rather than a `miot.call.outcome` of our own: it is
  stable semconv, it is what RPC metrics require on failure, and it is contractually low cardinality.
  Success sets no `error.type`, per semconv — `error_type=""` is the success series.
  `stamp_retry_exhausted` is deliberately **not** a member, because every such failure is also a
  timeout, a device error or a transport error, and promoting it would erase the code on exactly the
  calls where it matters.

  Anything that is not a `MiotError` gets semconv's own `_OTHER` rather than a guess. A Mongo fault or
  a programming error surfacing on this path is not a device fault, and folding it into
  `transport_error` would put our bugs in the device's column.

  `jsonrpc.protocol.version` is not emitted: it is defined as the value of the request's `jsonrpc`
  member and a miIO packet has none — the payload is JSON-RPC 1.0-shaped, and asserting `"2.0"` would
  be a fabrication. `jsonrpc.request.id` is not emitted either; it is a UNIX timestamp minted inside
  `OutgoingPacket` and never surfaced. `network.transport` stays even though the RPC conventions
  dropped it, because UDP is what makes a failure ten seconds of silence.

  Note `rpc.response.status_code` being a string also sidesteps the Grafana TableNG crash that sparse
  _numeric_ span attributes cause — the same reason identifiers became strings.

  ## Metrics

  | Metric                      | Instrument | Unit          | Attributes                                                       |
  | --------------------------- | ---------- | ------------- | ---------------------------------------------------------------- |
  | `miot.client.call.duration` | Histogram  | `s`           | `rpc.method`, `error.type`                                       |
  | `miot.property.rejections`  | Counter    | `{rejection}` | `rpc.method`, `rpc.response.status_code`, `miot.property.source` |

  - **Not `rpc.client.call.duration`**, deliberately. The RPC client metric conventions make
    `server.address` **required**, and that is one LAN address per physical device — the per-device
    cardinality this repo already refuses on `job.*`. Emitting the reserved name without a required
    attribute produces a non-conformant metric under a name tools assume is conformant. Same reasoning
    that made the job namespace `job.*` and not `faas.*`; the shape is identical, so it converges by
    rename if the constraint ever lifts.
  - Buckets are the semconv-recommended RPC set extended past 10s, because 10s is not a tail here — it
    is `MIOT_TIMEOUT_MS` exactly, and the stamp-refresh retry doubles it.
  - `rpc.response.status_code` is on the counter and **not** the histogram: nobody asks how long a
    `-4004` took, and ~15 codes across 16 buckets buys nothing the counter gives for one series each.
  - `miot.property.source` is on the counter only. A bulk read mixes provenances, so a call has no
    honest single value, and an attribute present on some series and absent on others makes every
    `sum by` over it lie.
  - `rpc.method` is on both. Read-versus-write refusal is the signature of an override with the wrong
    `access`.
  - Never `miot.device.id`, `miot.siid`, `miot.piid` or `server.address` on either.

  `rejected_locally` is recorded from `DeviceCommandService`, which raises no span for it on purpose —
  a client span for a call that never left the process would be a lie. The metric is therefore the
  only always-on evidence that Loxone is asking for a key in neither the spec nor the overrides, which
  is the mirror image of a device refusal.

  A property the device omits from a bulk read response entirely is recorded as
  `rpc.response.status_code="_MISSING"`. The `-1` filler is ours, not the device's, and putting it on
  the attribute would invent a miIO code and sort in among the real ones.

  ## Logs

  Device faults keep their readable message and gain structured fields — `errorType`, `statusCode`,
  `stampRefreshed`, `consecutiveErrors` — so Loki filters on them instead of regexing prose. Each
  refused property in a bulk read gets its own `warn` carrying the key, siid/piid, provenance and
  code. Both sites run inside an active span, so `WinstonInstrumentation` stamps `trace_id` for free.

  ## Answering the question

  ```traceql
  { span.miot.device.id = "1141132187" && span.rpc.response.status_code != "" }
  | select(span.miot.command, span.rpc.response.status_code, span.miot.property.source)
  ```

  ```promql
  sum by (rpc_response_status_code, miot_property_source) (
    rate(miot_property_rejections_total[1h])
  )
  ```

### Patch Changes

- [`55f6775`](https://github.com/radoslavirha/iot-miniservers/commit/55f6775ffe2760a78e86d72d7cd322ab67935dd6) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Emit `miot.*` identifier attributes as strings, not integers.

  A Grafana 13.0.1 table panel running a Tempo TraceQL query with `select(span.miot.device.id, …)`
  crashed outright:

  ```
  TypeError: Cannot read properties of undefined (reading '0')
    at eval (eval at Mo (utils.ts:821), <anonymous>)   ← the new Function()-compiled row accessor
    at hooks.ts:301 / useMemo / hooks.ts:288
    at ql (TableNG.tsx:217)
  ```

  Bisected against live data one attribute at a time at a fixed window: `select(span.http.request.method,
span.url.path)` (strings, present on every matched span) renders; `select(span.miot.command,
span.http.response.status_code)` (absent from every matched span) renders; `select(span.miot.device.id)`
  (int, present on **some** matched spans) crashes. Tempo exports the attribute as `intValue` on the
  `poll device` span and not on the sibling mongoose spans, Grafana builds a sparse numeric column in
  the nested sub-frame, and the compiled row accessor dereferences the hole. The two string attributes
  above are equally sparse and are fine.

  String is also the more correct choice independently of the Grafana bug. `miot.device.id` is an
  **identifier**, not a measurement: nothing sums, averages or ranges over it, so the integer it
  happens to be carries no arithmetic meaning worth keeping — and OTel models identifiers as strings
  even when the underlying value is numeric (`service.instance.id`, `messaging.message.id`,
  `k8s.pod.uid`). It removes a TraceQL trap too, since an int attribute has to be filtered unquoted
  (`span.miot.device.id = 1141132187`) and quoting it by habit silently matches nothing.

  Now a **repo-local rule**, written down because no semantic convention covers `miot.*` and the
  failure mode is invisible until a dashboard happens to `select()` the attribute:

  > **Identifier attributes are strings, quantity attributes are numbers.**

  - **Strings, via the new `identifierAttribute()` in `src/otel/telemetry.ts`:** `miot.device.id`
    (every call site — the miot CLIENT span, the UDP and MQTT consumer spans, the notification
    publish span, the poll device span), `miot.device.storage_id` (already a string; routed through
    the helper so a future change of storage id type cannot slip a number onto a span), and
    `miot.siid` / `miot.piid` / `miot.aiid`.
  - **Unchanged, because they are quantities:** `miot.property.count`, `miot.poll.device.count`,
    `miot.poll.failing.count`, `miot.poll.interval_ms`, `miot.poll.subscription.count`, plus the
    semconv attributes beside them — `server.port`, `network.peer.port`, `network.local.port`,
    `messaging.message.body.size`, `messaging.mqtt.qos`. Those are aggregated, and semconv _requires_
    integers for several; stringifying them would break both the panel maths and the convention.

  `siid`/`piid`/`aiid` are identifiers rather than indices despite looking like small ordinals: they
  are the coordinates a call is addressed to — `siid=2,piid=1` is "the vacuum service's status
  property" — and `siid + 1` names an unrelated service rather than the next one. They also have the
  same sparse shape as the device id, appearing only on the `miot *` client spans, so leaving them
  numeric would have left the identical crash armed on a different column.

  `identifierAttribute()` is a helper rather than a bare `String()` at each call site because a miot
  handshake is the call that _asks_ for the device id, so the value is `undefined` there;
  `String(undefined)` would put the literal `"undefined"` on that span. `undefined` in, `undefined`
  out — an absent attribute stays absent.

  **Metric attributes are untouched.** The `job.*` instruments deliberately carry no device id, and
  `runJob` still never copies span attributes onto a metric.

  Tests assert the string form at every call site and a new one pins the _type_ rather than the
  value, so a call site that drops `identifierAttribute()` fails in CI instead of at the next
  dashboard load.

- Updated dependencies [[`55f6775`](https://github.com/radoslavirha/iot-miniservers/commit/55f6775ffe2760a78e86d72d7cd322ab67935dd6)]:
  - @radoslavirha/miot-device@0.6.0

## 0.21.0

### Minor Changes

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

### Patch Changes

- Updated dependencies [[`fe19ecb`](https://github.com/radoslavirha/iot-miniservers/commit/fe19ecb0468ec0e5a93379a4b988e573b88c3df2)]:
  - @radoslavirha/otel@0.6.0
  - @radoslavirha/miot-device@0.5.0

## 0.20.0

### Minor Changes

- [`b3c30db`](https://github.com/radoslavirha/iot-miniservers/commit/b3c30db5964b8a55e912c6442dcf47ddd3a1e1ee) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Trace MQTT publishes and inbound commands.

  MQTT was invisible in Tempo. The `message` handler ran in a root context, so the miot cloud
  call a command triggered became an orphan trace with nothing tying it to the command; the
  response and notification publishes produced no spans at all. There is no MQTT
  instrumentation in `opentelemetry-js-contrib` to register, and the only community package
  (`aedes-otel-instrumentation`) targets the Aedes broker rather than an MQTT.js client.

  `@radoslavirha/otel` gains `withMqttPublishSpan` / `withMqttConsumeSpan`, which raise
  PRODUCER and CONSUMER spans with the messaging semantic-convention attributes and carry W3C
  trace context over MQTT 5 user properties. They are transport-typed but library-agnostic —
  the carrier is a plain string map, so the package takes no dependency on `mqtt`.

  `miot-bridge-api` wires them into its three MQTT call sites via a new `MqttTracingService`,
  and the client now connects with `protocolVersion: 5` so user properties are available to
  carry the header. Span names come from new `…TopicTemplate` methods on `MqttTopicService`
  rather than the concrete topic, which embeds a device id and would otherwise give Tempo one
  span name per device.

  Also fixes `MqttTopicService` building every topic with a leading slash when no
  `mqtt.topicPrefix` was configured, which disagreed with the unslashed form
  `extractDeviceIdFromCommandTopic` matches against and dropped every inbound command. Latent
  in production, where a prefix is always set.

### Patch Changes

- Updated dependencies [[`b3c30db`](https://github.com/radoslavirha/iot-miniservers/commit/b3c30db5964b8a55e912c6442dcf47ddd3a1e1ee)]:
  - @radoslavirha/otel@0.5.0

## 0.19.4

### Patch Changes

- [`6c82bdb`](https://github.com/radoslavirha/iot-miniservers/commit/6c82bdb4db625aaec873d51b4343d23b508e84bb) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Fix root documentation page

## 0.19.3

### Patch Changes

- Updated dependencies [[`d1d7337`](https://github.com/radoslavirha/iot-miniservers/commit/d1d73375fdbfe1a4df0407c63a6ba910944e3c4e)]:
  - @radoslavirha/tsed-http-provider@0.2.2

## 0.19.2

### Patch Changes

- Updated dependencies [[`a97c558`](https://github.com/radoslavirha/iot-miniservers/commit/a97c558d31f8ae3095b1d1553626f9fd2e625896)]:
  - @radoslavirha/tsed-http-provider@0.2.1

## 0.19.1

### Patch Changes

- [#61](https://github.com/radoslavirha/iot-miniservers/pull/61) [`9bec12c`](https://github.com/radoslavirha/iot-miniservers/commit/9bec12c6b3fc8cdb9cc910c155647ef0d48862d3) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Flush OTEL on shutdown.

  `onStopped: () => openTelemetry.shutdown()` runs after the platform stops, so the drain's
  spans, logs and metrics reach the collector instead of dying with the process. The
  `uncaughtException` / `unhandledRejection` path flushes too — the crash's own telemetry is
  the trace most worth having and the one that was always lost.

- Updated dependencies [[`9bec12c`](https://github.com/radoslavirha/iot-miniservers/commit/9bec12c6b3fc8cdb9cc910c155647ef0d48862d3), [`9bec12c`](https://github.com/radoslavirha/iot-miniservers/commit/9bec12c6b3fc8cdb9cc910c155647ef0d48862d3)]:
  - @radoslavirha/otel@0.4.0
  - @radoslavirha/tsed-health@0.2.0

## 0.19.0

### Minor Changes

- [`8616300`](https://github.com/radoslavirha/iot-miniservers/commit/86163000f67cbfd7388aa1a39e4fd1cf24d6cf9b) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Add Kubernetes health endpoints: `/health/live`, `/health/ready` and `/health`.

  `/health/live` is shallow by design — it performs no I/O and stays 200 with both MongoDB
  and the MQTT broker down, so a dependency blip can never restart every replica at once.
  `/health/ready` reports 503 when either is unreachable, which removes the pod from the
  Service's Endpoints without restarting it.

  The MQTT check is the only signal a mid-life broker outage produces: `MqttClientProvider`
  rejects only during startup, so reconnects afterwards are silent while the process keeps
  looking healthy. Either dependency disabled by configuration reports `pass`, so a
  cache-backed or HTTP-only deployment is not left permanently NotReady.

  SIGTERM now drains before shutting down: readiness starts failing immediately, in-flight
  requests are given time to finish, and `platform.stop()` is awaited. Previously it was
  neither awaited nor guarded against a second signal, and `beforeExit` could trigger a
  shutdown that was never requested.

## 0.18.4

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

## 0.18.3

### Patch Changes

- [`4a34a89`](https://github.com/radoslavirha/iot-miniservers/commit/4a34a892fa02d4d44307e756a9cab77c1e68256a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update packages

- Updated dependencies [[`4a34a89`](https://github.com/radoslavirha/iot-miniservers/commit/4a34a892fa02d4d44307e756a9cab77c1e68256a)]:
  - @radoslavirha/otel@0.3.2
  - @radoslavirha/miot-device@0.4.4

## 0.18.2

### Patch Changes

- [`422cfcf`](https://github.com/radoslavirha/iot-miniservers/commit/422cfcf17880bbd18b824b20592cac85e007ec88) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update packages

- Updated dependencies [[`422cfcf`](https://github.com/radoslavirha/iot-miniservers/commit/422cfcf17880bbd18b824b20592cac85e007ec88)]:
  - @radoslavirha/miot-device@0.4.3
  - @radoslavirha/otel@0.3.1

## 0.18.1

### Patch Changes

- [`065250c`](https://github.com/radoslavirha/iot-miniservers/commit/065250c3c2a1f91797e1f8bb6e6db318a88ff93f) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Startup script fix

## 0.18.0

### Minor Changes

- [`aeff188`](https://github.com/radoslavirha/iot-miniservers/commit/aeff188f97952da65227e41d36e7fec2626f8cb2) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies

### Patch Changes

- Updated dependencies [[`aeff188`](https://github.com/radoslavirha/iot-miniservers/commit/aeff188f97952da65227e41d36e7fec2626f8cb2), [`ccd9628`](https://github.com/radoslavirha/iot-miniservers/commit/ccd9628a9d80104c53779572a720546229720e19)]:
  - @radoslavirha/otel@0.3.0

## 0.17.2

### Patch Changes

- [`8bb6799`](https://github.com/radoslavirha/iot-miniservers/commit/8bb679916e23e64df4dd97643f1494e01ef710c2) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update packages

- Updated dependencies [[`8bb6799`](https://github.com/radoslavirha/iot-miniservers/commit/8bb679916e23e64df4dd97643f1494e01ef710c2)]:
  - @radoslavirha/miot-device@0.4.2
  - @radoslavirha/otel@0.2.2

## 0.17.1

### Patch Changes

- [`6a21d27`](https://github.com/radoslavirha/iot-miniservers/commit/6a21d27ec7dae43558bb78e832e0c92dcfc3c2cc) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Test deploy

- Updated dependencies [[`6a21d27`](https://github.com/radoslavirha/iot-miniservers/commit/6a21d27ec7dae43558bb78e832e0c92dcfc3c2cc)]:
  - @radoslavirha/miot-device@0.4.1
  - @radoslavirha/otel@0.2.1

## 0.17.0

### Minor Changes

- [`e77d857`](https://github.com/radoslavirha/iot-miniservers/commit/e77d8576a2b70d8f06fd357c74fe436fc4676b74) Thanks [@radoslavirha](https://github.com/radoslavirha)! - test relase

- [`f820b31`](https://github.com/radoslavirha/iot-miniservers/commit/f820b31645a39d9e68adddefca68bd0127fe6dcb) Thanks [@radoslavirha](https://github.com/radoslavirha)! - OTEL updates

### Patch Changes

- Updated dependencies [[`e77d857`](https://github.com/radoslavirha/iot-miniservers/commit/e77d8576a2b70d8f06fd357c74fe436fc4676b74)]:
  - @radoslavirha/miot-device@0.4.0
  - @radoslavirha/otel@0.2.0

## 0.16.0

### Minor Changes

- [`d5c0b1f`](https://github.com/radoslavirha/iot-miniservers/commit/d5c0b1f321e9be86b2270d6435c9a5fcfff2a677) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update MQTT topics

## 0.15.0

### Minor Changes

- [`025b7db`](https://github.com/radoslavirha/iot-miniservers/commit/025b7db8f242024cc17c0406b63ef9c344159860) Thanks [@radoslavirha](https://github.com/radoslavirha)! - OTEL

## 0.14.0

### Minor Changes

- [`5c4f307`](https://github.com/radoslavirha/iot-miniservers/commit/5c4f30794812819a3350341cc7e0d8fcfb533edb) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Implement logger

### Patch Changes

- Updated dependencies [[`5c4f307`](https://github.com/radoslavirha/iot-miniservers/commit/5c4f30794812819a3350341cc7e0d8fcfb533edb)]:
  - @radoslavirha/miot-device@0.3.0

## 0.13.0

### Minor Changes

- [`3e839ad`](https://github.com/radoslavirha/iot-miniservers/commit/3e839adecbe9b83082886dbfc929aacd0f987250) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Change miot logic

### Patch Changes

- Updated dependencies [[`3e839ad`](https://github.com/radoslavirha/iot-miniservers/commit/3e839adecbe9b83082886dbfc929aacd0f987250)]:
  - @radoslavirha/miot-device@0.2.0

## 0.12.5

### Patch Changes

- [`e585962`](https://github.com/radoslavirha/iot-miniservers/commit/e58596279df17e882007d2dbdb7967e7ae9b9fe5) Thanks [@radoslavirha](https://github.com/radoslavirha)! - CI bugs

- Updated dependencies [[`e585962`](https://github.com/radoslavirha/iot-miniservers/commit/e58596279df17e882007d2dbdb7967e7ae9b9fe5)]:
  - @radoslavirha/miot-device@0.1.4

## 0.12.4

### Patch Changes

- [`94f9770`](https://github.com/radoslavirha/iot-miniservers/commit/94f9770ac9a3de6e6decbc121c3b247d18b9dd57) Thanks [@radoslavirha](https://github.com/radoslavirha)! - CI bugs

- Updated dependencies [[`94f9770`](https://github.com/radoslavirha/iot-miniservers/commit/94f9770ac9a3de6e6decbc121c3b247d18b9dd57)]:
  - @radoslavirha/miot-device@0.1.3

## 0.12.3

### Patch Changes

- [`f3e45e5`](https://github.com/radoslavirha/iot-miniservers/commit/f3e45e5cbe74996468ea7d1894cb0049209a37d8) Thanks [@radoslavirha](https://github.com/radoslavirha)! - CI fixing

- Updated dependencies [[`f3e45e5`](https://github.com/radoslavirha/iot-miniservers/commit/f3e45e5cbe74996468ea7d1894cb0049209a37d8)]:
  - @radoslavirha/miot-device@0.1.2

## 0.12.2

### Patch Changes

- [`f8c44dc`](https://github.com/radoslavirha/iot-miniservers/commit/f8c44dcfaa3b7dd865fea0cd9d67cc690cde7161) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Separate miot logic

- Updated dependencies [[`f8c44dc`](https://github.com/radoslavirha/iot-miniservers/commit/f8c44dcfaa3b7dd865fea0cd9d67cc690cde7161)]:
  - @radoslavirha/miot-device@0.1.1

## 0.12.1

### Patch Changes

- [`17b91f8`](https://github.com/radoslavirha/iot-miniservers/commit/17b91f8c6bc21dedf1ff14aec452e0bc5db6cda2) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Fix unhandled rejection

## 0.12.0

### Minor Changes

- [`b65fc72`](https://github.com/radoslavirha/iot-miniservers/commit/b65fc72770dbe0e9f93851e94dd957bdf8905489) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Fix overrides in notification registry

## 0.11.0

### Minor Changes

- [`41bcfce`](https://github.com/radoslavirha/iot-miniservers/commit/41bcfce9673d235e7c7fc4ed9dc20df7def594fd) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Property overrides

## 0.10.0

### Minor Changes

- [`2fe0574`](https://github.com/radoslavirha/iot-miniservers/commit/2fe0574c08f19a047116b8bcf3f780c25ace3620) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Raw commands

## 0.9.0

### Minor Changes

- [`5ac3a67`](https://github.com/radoslavirha/iot-miniservers/commit/5ac3a67dbb0f2956fab8cc6b7df1aba9a794ba89) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Changed responses in all transports

## 0.8.1

### Patch Changes

- [`f8215a3`](https://github.com/radoslavirha/iot-miniservers/commit/f8215a33d43cb9b566274b2734888fcdccf2fdba) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Fix handling empty mqtt messages

## 0.8.0

### Minor Changes

- [`54e2c78`](https://github.com/radoslavirha/iot-miniservers/commit/54e2c787e0fc0b13a3fab8fcc593f9be96f1f87e) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Spring vibe coding cleanup

## 0.7.0

### Minor Changes

- [`cdf137b`](https://github.com/radoslavirha/iot-miniservers/commit/cdf137b75a9f51445be1247be68775de20f4736f) Thanks [@radoslavirha](https://github.com/radoslavirha)! - MongoDB support

## 0.6.0

### Minor Changes

- [`c8b9b54`](https://github.com/radoslavirha/iot-miniservers/commit/c8b9b54b5fd4a25850420a5ea67b00d2beca7b2b) Thanks [@radoslavirha](https://github.com/radoslavirha)! - MongoDB connection

## 0.5.0

### Minor Changes

- [`7a7df98`](https://github.com/radoslavirha/iot-miniservers/commit/7a7df98b39c395711b5187e96da906ce6e59e77e) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update toolkit-hub

## 0.4.0

### Minor Changes

- [`ebdfa57`](https://github.com/radoslavirha/iot-miniservers/commit/ebdfa57944736c9cd2bd61fd4750aff5f9331c15) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Remove API versioning, not needed

## 0.3.1

### Patch Changes

- [`a2c282c`](https://github.com/radoslavirha/iot-miniservers/commit/a2c282cca72175b94673d0bb5e45dc9f04bd0724) Thanks [@radoslavirha](https://github.com/radoslavirha)! - configurable MQTT topic prefix

## 0.3.0

### Minor Changes

- [`f4fb286`](https://github.com/radoslavirha/iot-miniservers/commit/f4fb286b8839736d00a14cc3c5bacd23d5d166d0) Thanks [@radoslavirha](https://github.com/radoslavirha)! - MQTT fully working

## 0.2.7

### Patch Changes

- [`c751da4`](https://github.com/radoslavirha/iot-miniservers/commit/c751da4c5c50c9e4e5468134cf066ad1ea914873) Thanks [@radoslavirha](https://github.com/radoslavirha)! - MQTT client

## 0.2.6

### Patch Changes

- [`efd4d94`](https://github.com/radoslavirha/iot-miniservers/commit/efd4d9454164b7214247100f54f4b2882f07abfd) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Log incoming UDP

## 0.2.5

### Patch Changes

- [`91cbbea`](https://github.com/radoslavirha/iot-miniservers/commit/91cbbea93b784e02bc3d98a0dc9510a287c8c194) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Test release

## 0.2.4

### Patch Changes

- [`10c964e`](https://github.com/radoslavirha/iot-miniservers/commit/10c964e49a8bbdd9856f70395b3eefdda85985d6) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Build issues

## 0.2.3

### Patch Changes

- [`0d504b7`](https://github.com/radoslavirha/iot-miniservers/commit/0d504b7e0fcf1b28ad59e8bb1b01844777e75073) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Fix docs build in CI

## 0.2.2

### Patch Changes

- [`7d56cb7`](https://github.com/radoslavirha/iot-miniservers/commit/7d56cb7e7467f7b06a848522a60d10aefec9dd78) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Fix build issues

## 0.2.1

### Patch Changes

- [`acb47f7`](https://github.com/radoslavirha/iot-miniservers/commit/acb47f7fdd3a9b332bc5bda009b3e9ff3c8953b0) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Improve docs build

## 0.2.0

### Minor Changes

- [`0d94528`](https://github.com/radoslavirha/iot-miniservers/commit/0d94528330e54d0f57a6fd436ec81e7d1c889f5f) Thanks [@radoslavirha](https://github.com/radoslavirha)! - General improvements
