# qr-manager-api

## 0.15.6

### Patch Changes

- [#698](https://github.com/radoslavirha/homelab-apps/pull/698) [`9572268`](https://github.com/radoslavirha/homelab-apps/commit/95722680745506182864624aabc2512ac40c46f9) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The image no longer holds `node-pg-migrate` and `pg`, which neither app uses.

## 0.15.5

### Patch Changes

- [#697](https://github.com/radoslavirha/homelab-apps/pull/697) [`c547bd4`](https://github.com/radoslavirha/homelab-apps/commit/c547bd4d98ce4400ccf5dafd7a7c84bebb2a042e) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The shared packages come from GitHub Packages instead of this repository, without a change in behaviour.

## 0.15.4

### Patch Changes

- [#683](https://github.com/radoslavirha/homelab-apps/pull/683) [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A 401 has the `WWW-Authenticate` header, and the log says why a caller was refused: `AUTH_REFUSED` with the methods, the reason and its detail, `AUTH_FORBIDDEN` with the subject and the required roles. `AuthenticationService` logs `AUTH_CONFIG` at start itself, through the app's `@radoslavirha/tsed-logger`, which is a peer now. `@Authenticate` takes at least one method, and `auth.verifications` counts a request once, also on a route with several methods.

- [#683](https://github.com/radoslavirha/homelab-apps/pull/683) [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The app stops at boot, naming the key, when a value under `auth` could never verify a token: an unknown algorithm or an empty list of them, `HS*` for a JWKS, a public key that does not fit its algorithm, a JWKS address that is not `http` or `https`, a `timeoutMs` above 2147483647, an empty `rolesClaim`.

- [#683](https://github.com/radoslavirha/homelab-apps/pull/683) [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Each migration engine has its own `events`, so `createMigrator()` takes no argument, and a missing migrations folder is a warning at boot in every app. `MigrationApplier` runs and logs migrations and reconcilers for the boot step and the command, and `PostgresSession` opens the database session of both. A run whose database goes away fails with the error of the migration and exit code 1.

- [#683](https://github.com/radoslavirha/homelab-apps/pull/683) [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The app stops at boot, naming the key, when an enabled signal under `otel` has an exporter address that is not `http` or `https`, or has no path: the exporters use the address as it is and add no `/v1/traces`. The address of a disabled signal is not checked.
- Updated dependencies [[`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a), [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a), [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a), [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a), [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a), [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a), [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a)]:
  - @radoslavirha/auth@0.7.0
  - @radoslavirha/tsed-auth@0.7.0
  - @radoslavirha/otel@0.8.0
  - @radoslavirha/tsed-migrations@0.5.0

## 0.15.3

### Patch Changes

- [#681](https://github.com/radoslavirha/homelab-apps/pull/681) [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A crash ends the process with exit code 1, also when stopping the platform or flushing the telemetry fails or takes longer than 10 seconds. Before, a stop that failed called the crash handler again without end, and a crash ended with exit code 0.

- [#681](https://github.com/radoslavirha/homelab-apps/pull/681) [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The package has a new name that says what it does. It never used `@radoslavirha/resilience`; its exports are the same.

- [#681](https://github.com/radoslavirha/homelab-apps/pull/681) [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The circuit breaker around the slug lookup opens after 5 failed lookups. Before, it needed 50 in 10 seconds and hardly ever opened.
- Updated dependencies [[`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456), [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456), [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456), [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456)]:
  - @radoslavirha/tsed-health@0.6.0
  - @radoslavirha/tsed-request-signal@0.3.0
  - @radoslavirha/resilience@0.4.0

## 0.15.2

### Patch Changes

- [#678](https://github.com/radoslavirha/homelab-apps/pull/678) [`32d63b4`](https://github.com/radoslavirha/homelab-apps/commit/32d63b4db7835bcbc5cd0be91af1db1fec1e1807) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Remove dependencies that nothing in the app uses, among them `compression`, `cookie-parser` and `@tsed/platform-cache`. The apps behave as before.

- [#677](https://github.com/radoslavirha/homelab-apps/pull/677) [`064d4f4`](https://github.com/radoslavirha/homelab-apps/commit/064d4f45b6717d02008a8c7f0fc2d8f15f7b9fad) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `typescript` and `@radoslavirha/config-typescript` are dev dependencies, so the images no longer contain the TypeScript compiler.
- Updated dependencies [[`064d4f4`](https://github.com/radoslavirha/homelab-apps/commit/064d4f45b6717d02008a8c7f0fc2d8f15f7b9fad), [`32d63b4`](https://github.com/radoslavirha/homelab-apps/commit/32d63b4db7835bcbc5cd0be91af1db1fec1e1807)]:
  - @radoslavirha/auth@0.6.4
  - @radoslavirha/resilience@0.3.1
  - @radoslavirha/tsed-auth@0.6.0
  - @radoslavirha/tsed-health@0.5.1
  - @radoslavirha/tsed-migrations@0.4.7
  - @radoslavirha/tsed-resilience@0.2.8

## 0.15.1

### Patch Changes

- [#631](https://github.com/radoslavirha/homelab-apps/pull/631) [`414dc12`](https://github.com/radoslavirha/homelab-apps/commit/414dc12fca63530fad6c46e61b8c634a2ac02be7) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Build with tsdown instead of SWC. Behaviour does not change. The image no longer holds `@swc/helpers`.

- [#639](https://github.com/radoslavirha/homelab-apps/pull/639) [`2dd7f45`](https://github.com/radoslavirha/homelab-apps/commit/2dd7f45d1ccf54f654e0f33df124d4f8217890b0) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `MongoIndexReconciler` waits until mongoose has created the collection before it creates the indexes. On a new database MongoDB could answer "ok" and leave a declared index out.
- Updated dependencies [[`43eedb6`](https://github.com/radoslavirha/homelab-apps/commit/43eedb649358fac536e45e660227bd1b51dc7abb), [`2dd7f45`](https://github.com/radoslavirha/homelab-apps/commit/2dd7f45d1ccf54f654e0f33df124d4f8217890b0), [`414dc12`](https://github.com/radoslavirha/homelab-apps/commit/414dc12fca63530fad6c46e61b8c634a2ac02be7), [`ce2d1e5`](https://github.com/radoslavirha/homelab-apps/commit/ce2d1e57ce1c1534b6db5902dfc7c60f22310343)]:
  - @radoslavirha/tsed-health@0.5.0
  - @radoslavirha/tsed-migrations@0.4.6
  - @radoslavirha/tsed-auth@0.5.6
  - @radoslavirha/tsed-resilience@0.2.7

## 0.15.0

### Minor Changes

- [#608](https://github.com/radoslavirha/homelab-apps/pull/608) [`55de346`](https://github.com/radoslavirha/homelab-apps/commit/55de346a0f0a61dcb15e61bfa2259afed624c656) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Every error is answered with the same JSON object (`name`, `message`, `status`, `errors`), with `@radoslavirha/tsed-platform` 8.0.0. Without `errorDetails` an unexpected error answers name and message of its status, such as `INTERNAL_SERVER_ERROR`, instead of the text `InternalServerError`. A client that disconnects before the answer is finished is logged as `Request aborted` at `warn`.

### Patch Changes

- [#608](https://github.com/radoslavirha/homelab-apps/pull/608) [`55de346`](https://github.com/radoslavirha/homelab-apps/commit/55de346a0f0a61dcb15e61bfa2259afed624c656) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The 400 for a missing request body, or one that is not valid JSON, says what is wrong with it.

- [#620](https://github.com/radoslavirha/homelab-apps/pull/620) [`7cc4a60`](https://github.com/radoslavirha/homelab-apps/commit/7cc4a601f8dc1c059538c94ede84b2386a2a7da8) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A crash by a value that is not an `Error`, such as `Promise.reject()`, is logged with that value. Before, the log held a `TypeError` of the crash handler, or no message at all.

- [#610](https://github.com/radoslavirha/homelab-apps/pull/610) [`7486539`](https://github.com/radoslavirha/homelab-apps/commit/7486539824fb63f8fbe9663d14a7f80777c2ce10) Thanks [@radoslavirha](https://github.com/radoslavirha)! - An error answer no longer holds the message of the error that caused it, such as `connect ECONNREFUSED` with an internal host and port. The cause of a failed upstream call is in its `Upstream HTTP request failed` log line and still on the exception as `origin`. A failed QR code lookup logs its cause as `QR_LOOKUP_FAILED`.

- [#589](https://github.com/radoslavirha/homelab-apps/pull/589) [`96e6bec`](https://github.com/radoslavirha/homelab-apps/commit/96e6becfed8dd766c7c35109aca23abc7c8300bf) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update `@radoslavirha/tsed-swagger` to 9.2.4. Swagger UI shows the "Select a definition" dropdown when an API has more than one document: in `miot-bridge-api` you can switch between `api` and `commands`.

- [#612](https://github.com/radoslavirha/homelab-apps/pull/612) [`8fa335e`](https://github.com/radoslavirha/homelab-apps/commit/8fa335e4f4a2c6688233ec37777c893181aea42f) Thanks [@radoslavirha](https://github.com/radoslavirha)! - An error answer takes nothing from the answer of an upstream, with `@radoslavirha/tsed-platform` 8.0.2. An unexpected error of an HTTP client was answered with the upstream's status and headers and is a 500 now: in `knowledge-base-api`, a 401 or 403 of GitHub for a write became one of the API. An HTTP exception keeps its own name, `errors` and headers when another error caused it.

- [#620](https://github.com/radoslavirha/homelab-apps/pull/620) [`7cc4a60`](https://github.com/radoslavirha/homelab-apps/commit/7cc4a601f8dc1c059538c94ede84b2386a2a7da8) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `migrate up` logs a warning with the path when the migrations folder does not exist.
- Updated dependencies [[`7cc4a60`](https://github.com/radoslavirha/homelab-apps/commit/7cc4a601f8dc1c059538c94ede84b2386a2a7da8), [`7cc4a60`](https://github.com/radoslavirha/homelab-apps/commit/7cc4a601f8dc1c059538c94ede84b2386a2a7da8), [`55de346`](https://github.com/radoslavirha/homelab-apps/commit/55de346a0f0a61dcb15e61bfa2259afed624c656), [`96e6bec`](https://github.com/radoslavirha/homelab-apps/commit/96e6becfed8dd766c7c35109aca23abc7c8300bf)]:
  - @radoslavirha/tsed-health@0.4.0
  - @radoslavirha/tsed-migrations@0.4.5
  - @radoslavirha/auth@0.6.3
  - @radoslavirha/otel@0.7.4
  - @radoslavirha/tsed-auth@0.5.5

## 0.14.2

### Patch Changes

- Updated dependencies [[`b9e1ddd`](https://github.com/radoslavirha/homelab-apps/commit/b9e1dddb5a137da26daa2df95c9a001fd94347cb)]:
  - @radoslavirha/otel@0.7.3

## 0.14.1

### Patch Changes

- Updated dependencies [[`cc40a49`](https://github.com/radoslavirha/homelab-apps/commit/cc40a496d22b8b2946fe3b9a24698f63d6dce9be)]:
  - @radoslavirha/resilience@0.3.0
  - @radoslavirha/tsed-health@0.3.11

## 0.14.0

### Minor Changes

- [#591](https://github.com/radoslavirha/homelab-apps/pull/591) [`6c7619e`](https://github.com/radoslavirha/homelab-apps/commit/6c7619e5694e1f416971a12b3b29ea55cd2f9dfe) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update the toolkit-hub packages, among them `@radoslavirha/tsed-platform` 7.0.0 and `@radoslavirha/tsed-mongoose` 6.0.0, and axios 1.23.0. The new configuration key `errorDetails` (default `false`) puts message and stack into every error answer. Without it an unexpected error answers only `InternalServerError`, in local runs too. An error named `MongooseError` or `MongoError` answers 500 instead of 400, validation errors no longer repeat the rejected value, and an error in a log line gives name, message and stack only. `mongodb.enabled` is now required where MongoDB is configured.

### Patch Changes

- [#595](https://github.com/radoslavirha/homelab-apps/pull/595) [`81d3e13`](https://github.com/radoslavirha/homelab-apps/commit/81d3e13ad8c8562a559b3c2ade956e47b40ac2a7) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The API description shows `GET /r/{slug}` as a route without a login, which it always was.
- Updated dependencies [[`6c7619e`](https://github.com/radoslavirha/homelab-apps/commit/6c7619e5694e1f416971a12b3b29ea55cd2f9dfe)]:
  - @radoslavirha/auth@0.6.2
  - @radoslavirha/otel@0.7.2
  - @radoslavirha/tsed-auth@0.5.4
  - @radoslavirha/tsed-migrations@0.4.4

## 0.13.0

### Minor Changes

- [#586](https://github.com/radoslavirha/homelab-apps/pull/586) [`e6f7d8e`](https://github.com/radoslavirha/homelab-apps/commit/e6f7d8e011f4c584be0a0171f849fb6d2ebf9d41) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `GET /qr-codes/:id/image` accepts a PNG `size` of up to 1024 px, down from 4096, to keep memory use of parallel renders low. A larger size gets `400`. The UI already downloads at 1024 px; use `format=svg` for larger prints.

## 0.12.6

### Patch Changes

- [#564](https://github.com/radoslavirha/homelab-apps/pull/564) [`6856fa9`](https://github.com/radoslavirha/homelab-apps/commit/6856fa9988899964e0b6372f30ba39dfc5b24412) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Build the image on `gcr.io/distroless/nodejs24-debian13:nonroot`. The Debian 12 tag no longer gets updates.

## 0.12.5

### Patch Changes

- [#557](https://github.com/radoslavirha/homelab-apps/pull/557) [`37515c0`](https://github.com/radoslavirha/homelab-apps/commit/37515c0542daba84c3bea92463966ead77b1b76c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies: the latest toolkit-hub packages, Ts.ED 8.53.2, mongoose 9.13.6 (security), OpenTelemetry JS 3.2 / 0.303, axios 1.22.0, jose 6.3.1, mqtt 5.18.1, `@modelcontextprotocol/server` 2.6.0, react-router-dom 7.18.8, vite 8.4.5 and other patch and minor releases. The refreshed lockfile also brings the fixed versions of hono, ws, cross-spawn and glob.
- Updated dependencies [[`37515c0`](https://github.com/radoslavirha/homelab-apps/commit/37515c0542daba84c3bea92463966ead77b1b76c)]:
  - @radoslavirha/auth@0.6.1
  - @radoslavirha/otel@0.7.1
  - @radoslavirha/tsed-auth@0.5.3
  - @radoslavirha/tsed-health@0.3.10
  - @radoslavirha/tsed-migrations@0.4.3
  - @radoslavirha/tsed-resilience@0.2.6

## 0.12.4

### Patch Changes

- [#529](https://github.com/radoslavirha/homelab-apps/pull/529) [`cdd1962`](https://github.com/radoslavirha/homelab-apps/commit/cdd1962ec364da4064510ae0d96a58cd3eae0218) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Bump toolkit-hub packages to their latest releases: `@radoslavirha/tsed-logger` 0.8.2 (the logged error response body no longer carries the request query string), `@radoslavirha/tsed-configuration` 0.11.5, `@radoslavirha/tsed-platform` 6.0.11 and `@radoslavirha/tsed-swagger` 9.1.26.
- Updated dependencies [[`2e3439a`](https://github.com/radoslavirha/homelab-apps/commit/2e3439a305e020417a04d2c3fc224bf2b14075fe), [`cdd1962`](https://github.com/radoslavirha/homelab-apps/commit/cdd1962ec364da4064510ae0d96a58cd3eae0218)]:
  - @radoslavirha/auth@0.6.0
  - @radoslavirha/tsed-auth@0.5.2
  - @radoslavirha/tsed-migrations@0.4.2

## 0.12.3

### Patch Changes

- [#497](https://github.com/radoslavirha/homelab-apps/pull/497) [`f749745`](https://github.com/radoslavirha/homelab-apps/commit/f7497451b918bef6acab8588d2fbedd7e562505a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Tests run against MongoDB 8.2 (the production major) through the shared `@radoslavirha/config-vitest/mongo-setup` global setup instead of `@tsed/testcontainers-mongo`'s `mongo:6.0.1`.
- Updated dependencies [[`f749745`](https://github.com/radoslavirha/homelab-apps/commit/f7497451b918bef6acab8588d2fbedd7e562505a)]:
  - @radoslavirha/tsed-health@0.3.9
  - @radoslavirha/tsed-migrations@0.4.1

## 0.12.2

### Patch Changes

- [#495](https://github.com/radoslavirha/homelab-apps/pull/495) [`6a9bd08`](https://github.com/radoslavirha/homelab-apps/commit/6a9bd08401427a0cf6301770c3d437b0938c96f3) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Bump toolkit-hub packages to their latest releases: `@radoslavirha/tsed-platform` 6.0.9 (Ts.ED TRACE/DEBUG lines are dropped from the logger bridge), `@radoslavirha/tsed-mongoose` 5.1.6, `@radoslavirha/tsed-configuration` 0.11.4, `@radoslavirha/tsed-swagger` 9.1.24, and `@radoslavirha/config-vitest` 0.6.0 for tests.
- Updated dependencies [[`6a9bd08`](https://github.com/radoslavirha/homelab-apps/commit/6a9bd08401427a0cf6301770c3d437b0938c96f3)]:
  - @radoslavirha/tsed-auth@0.5.1

## 0.12.1

### Patch Changes

- [#493](https://github.com/radoslavirha/homelab-apps/pull/493) [`29006fd`](https://github.com/radoslavirha/homelab-apps/commit/29006fd481c271364e2eeb5355b6913ed1d85b6d) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The `migrate up` command runs on `MigrationCommandRunner` from `@radoslavirha/tsed-migrations` and logs through a command logger built from `config.logger` alone; knowledge-base-api's command no longer loads the auth provider.
- Updated dependencies [[`29006fd`](https://github.com/radoslavirha/homelab-apps/commit/29006fd481c271364e2eeb5355b6913ed1d85b6d), [`29006fd`](https://github.com/radoslavirha/homelab-apps/commit/29006fd481c271364e2eeb5355b6913ed1d85b6d)]:
  - @radoslavirha/tsed-migrations@0.4.0

## 0.12.0

### Minor Changes

- [#488](https://github.com/radoslavirha/homelab-apps/pull/488) [`91be48b`](https://github.com/radoslavirha/homelab-apps/commit/91be48bf6263e09a7820f0d9c3ee709b26d1471c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Pods in `VERIFY` check the indexes the models declare and refuse to boot when one is missing; the `migrate up` command applies them through the same reconciler.

### Patch Changes

- Updated dependencies [[`61811d2`](https://github.com/radoslavirha/homelab-apps/commit/61811d2aeb60f7695458ee47038cb9702a1727af), [`91be48b`](https://github.com/radoslavirha/homelab-apps/commit/91be48bf6263e09a7820f0d9c3ee709b26d1471c)]:
  - @radoslavirha/tsed-migrations@0.3.0

## 0.11.0

### Minor Changes

- [#485](https://github.com/radoslavirha/homelab-apps/pull/485) [`6f22da0`](https://github.com/radoslavirha/homelab-apps/commit/6f22da0249c820476d500a6bdc4e7dc2060d273f) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `migrate up` applies database migrations and creates the declared indexes; the server applies or verifies them at start (`migrations.mode`).

### Patch Changes

- Updated dependencies [[`e98adce`](https://github.com/radoslavirha/homelab-apps/commit/e98adceb80ca83071233a20732446a7b6e718ccf)]:
  - @radoslavirha/tsed-migrations@0.2.1

## 0.10.16

### Patch Changes

- [`391df4b`](https://github.com/radoslavirha/homelab-apps/commit/391df4bb048c940e4b28d1d649d3e656f6b18696) Thanks [@radoslavirha](https://github.com/radoslavirha)! - READMEs carry YAML frontmatter: `type`, `description`, `tags` and `component`.

## 0.10.15

### Patch Changes

- [#468](https://github.com/radoslavirha/homelab-apps/pull/468) [`e4961db`](https://github.com/radoslavirha/homelab-apps/commit/e4961db9880067d0e312a4ea7c91dfa5df4eec21) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Add a `dist/cli.js migrate up` command entry point (no-op for now) for the future migration Job.

## 0.10.14

### Patch Changes

- [#461](https://github.com/radoslavirha/homelab-apps/pull/461) [`7280b6e`](https://github.com/radoslavirha/homelab-apps/commit/7280b6eaa983e16263ebe31a6fd29674379878ca) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Internal: helpers moved from exported functions into classes, and callers moved to the class-based `@radoslavirha/auth` / `@radoslavirha/tsed-auth` API. No behaviour change.

- [#460](https://github.com/radoslavirha/homelab-apps/pull/460) [`bbc2b11`](https://github.com/radoslavirha/homelab-apps/commit/bbc2b11a79f42c9f5cfbbe16797b2a53c93331ef) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update `@radoslavirha/tsed-logger` to 0.8.0, `config-typescript` to 1.2.0, `config-vitest` to 0.5.0, `tsed-common` to 0.7.4, `tsed-platform` to 6.0.7, `tsed-configuration` to 0.11.2, `tsed-swagger` to 9.1.22 and `tsed-mongoose` to 5.1.5. Ts.ED packages now build with decorator metadata (`design:paramtypes`), and specs compile with Vite's Oxc transform instead of SWC. knowledge-base-api's `LoggerProvider` passes its `metaProvider` inside the single `Logger` options object.

- [#461](https://github.com/radoslavirha/homelab-apps/pull/461) [`7280b6e`](https://github.com/radoslavirha/homelab-apps/commit/7280b6eaa983e16263ebe31a6fd29674379878ca) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update toolkit-hub: `tsed-configuration` 0.11.3, `tsed-logger` 0.8.1, `tsed-platform` 6.0.8, `tsed-swagger` 9.1.23.
- Updated dependencies [[`7280b6e`](https://github.com/radoslavirha/homelab-apps/commit/7280b6eaa983e16263ebe31a6fd29674379878ca), [`7280b6e`](https://github.com/radoslavirha/homelab-apps/commit/7280b6eaa983e16263ebe31a6fd29674379878ca), [`bbc2b11`](https://github.com/radoslavirha/homelab-apps/commit/bbc2b11a79f42c9f5cfbbe16797b2a53c93331ef), [`7280b6e`](https://github.com/radoslavirha/homelab-apps/commit/7280b6eaa983e16263ebe31a6fd29674379878ca), [`bbc2b11`](https://github.com/radoslavirha/homelab-apps/commit/bbc2b11a79f42c9f5cfbbe16797b2a53c93331ef)]:
  - @radoslavirha/auth@0.5.0
  - @radoslavirha/tsed-auth@0.5.0
  - @radoslavirha/tsed-resilience@0.2.5
  - @radoslavirha/tsed-health@0.3.8

## 0.10.13

### Patch Changes

- [#452](https://github.com/radoslavirha/homelab-apps/pull/452) [`2c01cef`](https://github.com/radoslavirha/homelab-apps/commit/2c01cef22a41cb1d4ef47374510d15ec2e2a9fa2) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update `@radoslavirha/tsed-configuration` to 0.11.1, `@radoslavirha/tsed-platform` to 6.0.6 and `@radoslavirha/tsed-swagger` to 9.1.21. In `CONFIGURATION.md`, every nested object, union and union variant is now its own closed `<details>` block, indented under its parent, and a union is printed in full wherever it occurs instead of pointing back to an earlier copy.
- Updated dependencies [[`2c01cef`](https://github.com/radoslavirha/homelab-apps/commit/2c01cef22a41cb1d4ef47374510d15ec2e2a9fa2)]:
  - @radoslavirha/tsed-auth@0.4.3

## 0.10.12

### Patch Changes

- [`d4e8f21`](https://github.com/radoslavirha/homelab-apps/commit/d4e8f210912ac3b2fcbe40ed8b3cbbf0db0d6b2b) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update `@radoslavirha/tsed-configuration` to 0.11.0, `@radoslavirha/tsed-platform` to 6.0.5 and `@radoslavirha/tsed-swagger` to 9.1.20. `CONFIGURATION.md` now collapses alternative configurations and per-entry blocks (e.g. each `externalApis` entry) into `<details>` sections.
- Updated dependencies [[`d4e8f21`](https://github.com/radoslavirha/homelab-apps/commit/d4e8f210912ac3b2fcbe40ed8b3cbbf0db0d6b2b)]:
  - @radoslavirha/tsed-auth@0.4.2

## 0.10.11

### Patch Changes

- [#446](https://github.com/radoslavirha/homelab-apps/pull/446) [`3b5d95e`](https://github.com/radoslavirha/homelab-apps/commit/3b5d95e48cb28f2073110a76052932fd42febe84) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Ship `CONFIGURATION.md`, a configuration reference generated from the config schema and pinned by a test, and update dependencies: the latest toolkit-hub packages (`@radoslavirha/tsed-configuration` 0.10.0, `@radoslavirha/utils` 0.11.0, `@radoslavirha/tsed-logger` 0.7.11 and patch releases), Ts.ED 8.46, mongoose 9.12 and other patch/minor releases.

- [#449](https://github.com/radoslavirha/homelab-apps/pull/449) [`3539f97`](https://github.com/radoslavirha/homelab-apps/commit/3539f9729aa84585a240da181eb847619123d9c1) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Upgrade OpenTelemetry JS to 3.x (SDK 3.1, experimental 0.301): `@opentelemetry/sdk-trace` replaces `sdk-trace-node`, and resources now also carry `os.*` and `service.instance.id`.

- [#449](https://github.com/radoslavirha/homelab-apps/pull/449) [`3539f97`](https://github.com/radoslavirha/homelab-apps/commit/3539f9729aa84585a240da181eb847619123d9c1) Thanks [@radoslavirha](https://github.com/radoslavirha)! - New `otel.resourceAttributes` config key: extra resource attributes (string, number or boolean) on every span, metric and log record. `service.name` and `service.version` stay app-owned and are rejected.
- Updated dependencies [[`3b5d95e`](https://github.com/radoslavirha/homelab-apps/commit/3b5d95e48cb28f2073110a76052932fd42febe84), [`3539f97`](https://github.com/radoslavirha/homelab-apps/commit/3539f9729aa84585a240da181eb847619123d9c1), [`3539f97`](https://github.com/radoslavirha/homelab-apps/commit/3539f9729aa84585a240da181eb847619123d9c1)]:
  - @radoslavirha/auth@0.4.1
  - @radoslavirha/resilience@0.2.7
  - @radoslavirha/otel@0.7.0
  - @radoslavirha/tsed-auth@0.4.1
  - @radoslavirha/tsed-health@0.3.7

## 0.10.10

### Patch Changes

- Updated dependencies [[`0c4b327`](https://github.com/radoslavirha/homelab-apps/commit/0c4b3276fcf804b8f90ec09616c66d326dc10410)]:
  - @radoslavirha/auth@0.4.0
  - @radoslavirha/tsed-auth@0.4.0

## 0.10.9

### Patch Changes

- Updated dependencies [[`e108147`](https://github.com/radoslavirha/homelab-apps/commit/e108147df23ae2606812a2fdd711280f0aba81b1)]:
  - @radoslavirha/resilience@0.2.6
  - @radoslavirha/tsed-health@0.3.6

## 0.10.8

### Patch Changes

- Updated dependencies [[`4cff1d9`](https://github.com/radoslavirha/homelab-apps/commit/4cff1d92dd56689bd05694bc697dd3c7bef3acaf)]:
  - @radoslavirha/resilience@0.2.5
  - @radoslavirha/tsed-health@0.3.5

## 0.10.7

### Patch Changes

- Updated dependencies []:
  - @radoslavirha/tsed-health@0.3.4

## 0.10.6

### Patch Changes

- [#338](https://github.com/radoslavirha/homelab-apps/pull/338) [`0accb0e`](https://github.com/radoslavirha/homelab-apps/commit/0accb0ec2d569606d179772fa0ae8b0a297cb4ad) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Ship the previous release's changes. That release was tagged, but its run failed before any image was built (`mcp/knowledge-base` had no `deploy.json`), so it was never deployed.

## 0.10.5

### Patch Changes

- [`099d0cd`](https://github.com/radoslavirha/homelab-apps/commit/099d0cd52cbb08f3bc850569b2fd5e6ab9b31f4b) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update packages
- Updated dependencies [[`20c61e5`](https://github.com/radoslavirha/homelab-apps/commit/20c61e558621cba57a2b2ae95d902d44ac35baab), [`099d0cd`](https://github.com/radoslavirha/homelab-apps/commit/099d0cd52cbb08f3bc850569b2fd5e6ab9b31f4b)]:
  - @radoslavirha/auth@0.3.0
  - @radoslavirha/otel@0.6.5
  - @radoslavirha/resilience@0.2.4
  - @radoslavirha/tsed-auth@0.3.1
  - @radoslavirha/tsed-health@0.3.3
  - @radoslavirha/tsed-resilience@0.2.4

## 0.10.4

### Patch Changes

- [#312](https://github.com/radoslavirha/homelab-apps/pull/312) [`7baecf1`](https://github.com/radoslavirha/homelab-apps/commit/7baecf1f2600671dcb61d420736e79b1eed97b4f) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Resolve providers through DI in specs and lint against `new` providers in tests (no runtime change).

## 0.10.3

### Patch Changes

- [#305](https://github.com/radoslavirha/homelab-apps/pull/305) [`04060aa`](https://github.com/radoslavirha/homelab-apps/commit/04060aa63618dfca2f24053b4ac1b6907b800d0a) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - OpenAPI now declares the error responses each route raises, with their exception class body.
- Updated dependencies [[`d5b67cb`](https://github.com/radoslavirha/homelab-apps/commit/d5b67cb7293177913233282fcac87de11563b933), [`d5b67cb`](https://github.com/radoslavirha/homelab-apps/commit/d5b67cb7293177913233282fcac87de11563b933), [`6bd3255`](https://github.com/radoslavirha/homelab-apps/commit/6bd32558bf2a34f2e3160a799d2618c3961853b5)]:
  - @radoslavirha/auth@0.2.2
  - @radoslavirha/tsed-auth@0.3.0

## 0.10.2

### Patch Changes

- [#263](https://github.com/radoslavirha/homelab-apps/pull/263) [`8f7974e`](https://github.com/radoslavirha/homelab-apps/commit/8f7974e8547efb54f4710d891f01e385bd2a6941) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - `GET /qr-codes/:id/image` accepts `download=1` to send `Content-Disposition: attachment` so cross-origin download links save the file.

- [#287](https://github.com/radoslavirha/homelab-apps/pull/287) [`da42e8c`](https://github.com/radoslavirha/homelab-apps/commit/da42e8c955d44249f2e43a2267c6c864a777ef5a) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Request validation is now strict: `null` or wrongly typed values (e.g. `{"active": null}`, `?active=foo`) are rejected with 400 instead of being coerced.
- Updated dependencies [[`663d4c8`](https://github.com/radoslavirha/homelab-apps/commit/663d4c8d756157cf23296c89ac1820ce0cb10971), [`bc14ed5`](https://github.com/radoslavirha/homelab-apps/commit/bc14ed5c75e154089fd6ff05a5e84be73ca4da9e), [`b5893aa`](https://github.com/radoslavirha/homelab-apps/commit/b5893aa9e781fbd6d8dc89cb2bcaa12687462c47), [`0a9369c`](https://github.com/radoslavirha/homelab-apps/commit/0a9369c419daabe2f2f15c10e28b1c3316b42fc9)]:
  - @radoslavirha/resilience@0.2.3
  - @radoslavirha/otel@0.6.4
  - @radoslavirha/tsed-resilience@0.2.3
  - @radoslavirha/tsed-health@0.3.2

## 0.10.1

### Patch Changes

- [#173](https://github.com/radoslavirha/homelab-apps/pull/173) [`c06b0ad`](https://github.com/radoslavirha/homelab-apps/commit/c06b0adf4032b82abed1bae16facc1af9fa0dac3) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `PUT /qr-codes/:id` now rejects an empty `targetURL` or `label` with 400, as `POST` does, instead of saving a broken QR code.

- [#193](https://github.com/radoslavirha/homelab-apps/pull/193) [`9a79cc4`](https://github.com/radoslavirha/homelab-apps/commit/9a79cc4da9cdb343560533a588f1cb4a2a64d2f1) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Requests with a malformed MongoDB `:id` now return 404 instead of an unhandled `CastError`.

- [#151](https://github.com/radoslavirha/homelab-apps/pull/151) [`f936e82`](https://github.com/radoslavirha/homelab-apps/commit/f936e821de13adc0de927d21f9cb735d209dd07f) Thanks [@radoslavirha](https://github.com/radoslavirha)! - PNG QR images now default to 512 px wide when no `size` is given, instead of a tiny ~108 px image.

- [#163](https://github.com/radoslavirha/homelab-apps/pull/163) [`87b6321`](https://github.com/radoslavirha/homelab-apps/commit/87b63216ee4de68dd3fb03451e12ea84f376e525) Thanks [@radoslavirha](https://github.com/radoslavirha)! - GET /r/:slug now answers 503 when the Mongo lookup circuit is open and 504 when the lookup times out, instead of a generic 500.

- [`824756b`](https://github.com/radoslavirha/homelab-apps/commit/824756b4d472000c8654370be46e29dba41be49c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies
- Updated dependencies [[`1be7a0d`](https://github.com/radoslavirha/homelab-apps/commit/1be7a0d96854461f62c726e3de31c63d579341ae), [`cec1af1`](https://github.com/radoslavirha/homelab-apps/commit/cec1af19636fb4fcf5bb70b4e82a03a4cfb94f8d), [`ca195ac`](https://github.com/radoslavirha/homelab-apps/commit/ca195ac644665ef17a5051bcb660f0f533cd3ba0), [`0a461a0`](https://github.com/radoslavirha/homelab-apps/commit/0a461a071568a6dec7294e4b8d99c1737909c35e), [`fb91de6`](https://github.com/radoslavirha/homelab-apps/commit/fb91de63e3153ea82048e1f3c2e0499163db3455), [`b63acb5`](https://github.com/radoslavirha/homelab-apps/commit/b63acb5585ae94c5b6bcdf09fe9477c9aef5e9e9), [`5b0afe3`](https://github.com/radoslavirha/homelab-apps/commit/5b0afe3c441136965e85847e5489a31d01459765), [`51ead60`](https://github.com/radoslavirha/homelab-apps/commit/51ead60f15ae873246c83aafe464fb46a3269945), [`d62060c`](https://github.com/radoslavirha/homelab-apps/commit/d62060cd2a3f4c4f6da4a02c0625772467560730), [`824756b`](https://github.com/radoslavirha/homelab-apps/commit/824756b4d472000c8654370be46e29dba41be49c)]:
  - @radoslavirha/otel@0.6.3
  - @radoslavirha/tsed-health@0.3.1
  - @radoslavirha/tsed-resilience@0.2.2
  - @radoslavirha/auth@0.2.1
  - @radoslavirha/resilience@0.2.2
  - @radoslavirha/tsed-auth@0.2.1

## 0.10.0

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

## 0.9.0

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

## 0.8.1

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

## 0.8.0

### Minor Changes

- [`5c05e0f`](https://github.com/radoslavirha/iot-miniservers/commit/5c05e0f4356127b1bfeb84bd72b291bec14e99a7) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Slim dockerfile

## 0.7.0

### Minor Changes

- [#100](https://github.com/radoslavirha/iot-miniservers/pull/100) [`8eff9a3`](https://github.com/radoslavirha/iot-miniservers/commit/8eff9a3fc7c6aea685ad23d70158346f9c1903d6) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `/qr-codes` now requires a verified caller.
  
  An unauthenticated `GET /qr-codes` answers `401` instead of returning every record. This is the first
  API in the repo to actually verify the tokens the frontend had already been sending.
  
  `@Authenticate(AuthMethod.Idp)` sits on the controller class, not on each method, so a route added
  tomorrow is protected the moment it is written. Two routes stay open, each for a reason that is written
  next to it: `GET /r/:slug` is the printed-QR redirect, scanned by an anonymous phone camera, and
  `GET /qr-codes/:id/image` is loaded by `<img src>`, which cannot send a header.
  
  A refused request answers `401`, and one whose token could not be verified answers `503` — a JWKS fetch
  that failed is our problem, not the caller's, and unlike `401` it is worth retrying. Neither says why.
  
  Credential headers are no longer written to the log. That is now the default in
  `@radoslavirha/tsed-logger`, so this service configures nothing.

### Patch Changes

- Updated dependencies [[`8eff9a3`](https://github.com/radoslavirha/iot-miniservers/commit/8eff9a3fc7c6aea685ad23d70158346f9c1903d6)]:
  - @radoslavirha/auth@0.2.0
  - @radoslavirha/tsed-auth@0.2.0

## 0.6.0

### Minor Changes

- [`e33dc87`](https://github.com/radoslavirha/iot-miniservers/commit/e33dc870f4d81ef17c43ec26f173bcd70e9df047) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Slug route is /r

## 0.5.9

### Patch Changes

- [`8046bc5`](https://github.com/radoslavirha/iot-miniservers/commit/8046bc5e20911838609caef053f1a5d209c3cd82) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies
- Updated dependencies [[`8046bc5`](https://github.com/radoslavirha/iot-miniservers/commit/8046bc5e20911838609caef053f1a5d209c3cd82)]:
  - @radoslavirha/otel@0.6.2
  - @radoslavirha/resilience@0.2.1
  - @radoslavirha/tsed-health@0.2.1
  - @radoslavirha/tsed-resilience@0.2.1

## 0.5.8

### Patch Changes

- [#75](https://github.com/radoslavirha/iot-miniservers/pull/75) [`67cf7d6`](https://github.com/radoslavirha/iot-miniservers/commit/67cf7d6d1ad6d99c8afcfe42ef4101190d7e3276) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Rebuild and redeploy after the changesets v3 upgrade skipped three release cycles

## 0.5.7

### Patch Changes

- [`3d969d2`](https://github.com/radoslavirha/iot-miniservers/commit/3d969d2d51fa57ff9ac117e7520e836c698b94cf) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Fix changeset release

## 0.5.6

### Patch Changes

- [`ec7c551`](https://github.com/radoslavirha/iot-miniservers/commit/ec7c55100731d2ea1790b5f7785ea4f0b8f5efcc) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Fix changeset releases

## 0.5.5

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
  - @radoslavirha/otel@0.6.1

## 0.5.4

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

## 0.5.3

### Patch Changes

- Updated dependencies [[`b3c30db`](https://github.com/radoslavirha/iot-miniservers/commit/b3c30db5964b8a55e912c6442dcf47ddd3a1e1ee)]:
  - @radoslavirha/otel@0.5.0

## 0.5.2

### Patch Changes

- [`6c82bdb`](https://github.com/radoslavirha/iot-miniservers/commit/6c82bdb4db625aaec873d51b4343d23b508e84bb) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Fix root documentation page

## 0.5.1

### Patch Changes

- [#61](https://github.com/radoslavirha/iot-miniservers/pull/61) [`9bec12c`](https://github.com/radoslavirha/iot-miniservers/commit/9bec12c6b3fc8cdb9cc910c155647ef0d48862d3) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Flush OTEL on shutdown.

  `onStopped: () => openTelemetry.shutdown()` runs after the platform stops, so the drain's
  spans, logs and metrics reach the collector instead of dying with the process. The
  `uncaughtException` / `unhandledRejection` path flushes too — the crash's own telemetry is
  the trace most worth having and the one that was always lost.

- Updated dependencies [[`9bec12c`](https://github.com/radoslavirha/iot-miniservers/commit/9bec12c6b3fc8cdb9cc910c155647ef0d48862d3), [`9bec12c`](https://github.com/radoslavirha/iot-miniservers/commit/9bec12c6b3fc8cdb9cc910c155647ef0d48862d3)]:
  - @radoslavirha/otel@0.4.0
  - @radoslavirha/tsed-health@0.2.0

## 0.5.0

### Minor Changes

- [`8616300`](https://github.com/radoslavirha/iot-miniservers/commit/86163000f67cbfd7388aa1a39e4fd1cf24d6cf9b) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Add Kubernetes health endpoints: `/health/live`, `/health/ready` and `/health`.

  `/health/live` is shallow by design — it performs no I/O and stays 200 while MongoDB is
  down, so a database blip can never restart every replica at once. `/health/ready` reports
  503 when the Mongo connection is not established, which removes the pod from the Service's
  Endpoints without restarting it. Mongo disabled by configuration reports `pass`, so a
  deployment that runs without it is not left permanently NotReady.

  SIGTERM now drains before shutting down: readiness starts failing immediately, in-flight
  requests are given time to finish, and `platform.stop()` is awaited. Previously it was
  neither awaited nor guarded against a second signal, and `beforeExit` could trigger a
  shutdown that was never requested.

## 0.4.4

### Patch Changes

- [#54](https://github.com/radoslavirha/iot-miniservers/pull/54) [`ccb17cc`](https://github.com/radoslavirha/iot-miniservers/commit/ccb17cc3238db60ecd521ce7606bd2687c580603) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Add transport-agnostic resilience (timeout, retry, circuit breaker) with AbortSignal support.

  - `@radoslavirha/resilience`: new package. cockatiel-backed `createResiliencePolicy` /
    `ResiliencePolicyFactory` wrapping any `(signal) => Promise<T>`, composed as
    retry → circuit breaker → timeout, plus `combineSignals` and re-exported error guards
    (`isBrokenCircuitError`, `isTaskCancelledError`).
  - `@radoslavirha/tsed-resilience`: new package. A `@RequestSignal()` parameter decorator that
    injects an `AbortSignal` tied to the HTTP request lifecycle, usable from `SINGLETON`
    controllers, plus `getRequestSignal(ctx)` for middlewares.
  - `@radoslavirha/http-provider`: **config shape changed** — `axios-retry` and the `retry` entry
    are replaced by an optional `resilience` section (timeout + retry + circuit breaker). Retry is
    now **opt-in** (`retry.count` defaults to `0`, previously `3`), and the retriable statuses
    moved from `retry.statusCodes` to a top-level `retriableStatusCodes` (default
    `[500, 502, 503, 504]`). The factory parses each entry through `HttpProviderEntrySchema`, so
    Zod supplies every default.
  - `qr-manager-api`: wires the redirect path (`RedirectController` → `QrCodeService` →
    `QrCodeMongoRepository.findBySlug`) through a resilience policy + `maxTimeMS`, cancelled by
    the request-lifecycle signal.

- Updated dependencies [[`ccb17cc`](https://github.com/radoslavirha/iot-miniservers/commit/ccb17cc3238db60ecd521ce7606bd2687c580603)]:
  - @radoslavirha/resilience@0.2.0
  - @radoslavirha/tsed-resilience@0.2.0

## 0.4.3

### Patch Changes

- [`4a34a89`](https://github.com/radoslavirha/iot-miniservers/commit/4a34a892fa02d4d44307e756a9cab77c1e68256a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update packages

- Updated dependencies [[`4a34a89`](https://github.com/radoslavirha/iot-miniservers/commit/4a34a892fa02d4d44307e756a9cab77c1e68256a)]:
  - @radoslavirha/otel@0.3.2

## 0.4.2

### Patch Changes

- [`422cfcf`](https://github.com/radoslavirha/iot-miniservers/commit/422cfcf17880bbd18b824b20592cac85e007ec88) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update packages

- Updated dependencies [[`422cfcf`](https://github.com/radoslavirha/iot-miniservers/commit/422cfcf17880bbd18b824b20592cac85e007ec88)]:
  - @radoslavirha/otel@0.3.1

## 0.4.1

### Patch Changes

- [`065250c`](https://github.com/radoslavirha/iot-miniservers/commit/065250c3c2a1f91797e1f8bb6e6db318a88ff93f) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Startup script fix

## 0.4.0

### Minor Changes

- [`aeff188`](https://github.com/radoslavirha/iot-miniservers/commit/aeff188f97952da65227e41d36e7fec2626f8cb2) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies

### Patch Changes

- Updated dependencies [[`aeff188`](https://github.com/radoslavirha/iot-miniservers/commit/aeff188f97952da65227e41d36e7fec2626f8cb2), [`ccd9628`](https://github.com/radoslavirha/iot-miniservers/commit/ccd9628a9d80104c53779572a720546229720e19)]:
  - @radoslavirha/otel@0.3.0

## 0.3.1

### Patch Changes

- [`8bb6799`](https://github.com/radoslavirha/iot-miniservers/commit/8bb679916e23e64df4dd97643f1494e01ef710c2) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update packages

- Updated dependencies [[`8bb6799`](https://github.com/radoslavirha/iot-miniservers/commit/8bb679916e23e64df4dd97643f1494e01ef710c2)]:
  - @radoslavirha/otel@0.2.2

## 0.3.0

### Minor Changes

- [`62e9e05`](https://github.com/radoslavirha/iot-miniservers/commit/62e9e05d40755a69d8aa76632d95d801d1fc28ec) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Adjustments in models

## 0.2.1

### Patch Changes

- [`6a21d27`](https://github.com/radoslavirha/iot-miniservers/commit/6a21d27ec7dae43558bb78e832e0c92dcfc3c2cc) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Test deploy

- Updated dependencies [[`6a21d27`](https://github.com/radoslavirha/iot-miniservers/commit/6a21d27ec7dae43558bb78e832e0c92dcfc3c2cc)]:
  - @radoslavirha/otel@0.2.1

## 0.2.0

### Minor Changes

- [`e77d857`](https://github.com/radoslavirha/iot-miniservers/commit/e77d8576a2b70d8f06fd357c74fe436fc4676b74) Thanks [@radoslavirha](https://github.com/radoslavirha)! - test relase

### Patch Changes

- Updated dependencies [[`e77d857`](https://github.com/radoslavirha/iot-miniservers/commit/e77d8576a2b70d8f06fd357c74fe436fc4676b74)]:
  - @radoslavirha/otel@0.2.0
