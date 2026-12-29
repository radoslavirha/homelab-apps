# @radoslavirha/tsed-migrations

## 0.5.0

### Minor Changes

- [#683](https://github.com/radoslavirha/homelab-apps/pull/683) [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Each migration engine has its own `events`, so `createMigrator()` takes no argument, and a missing migrations folder is a warning at boot in every app. `MigrationApplier` runs and logs migrations and reconcilers for the boot step and the command, and `PostgresSession` opens the database session of both. A run whose database goes away fails with the error of the migration and exit code 1.

## 0.4.7

### Patch Changes

- [#677](https://github.com/radoslavirha/homelab-apps/pull/677) [`064d4f4`](https://github.com/radoslavirha/homelab-apps/commit/064d4f45b6717d02008a8c7f0fc2d8f15f7b9fad) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `typescript` and `@radoslavirha/config-typescript` are dev dependencies, so the images no longer contain the TypeScript compiler.

## 0.4.6

### Patch Changes

- [#639](https://github.com/radoslavirha/homelab-apps/pull/639) [`2dd7f45`](https://github.com/radoslavirha/homelab-apps/commit/2dd7f45d1ccf54f654e0f33df124d4f8217890b0) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `MongoIndexReconciler` waits until mongoose has created the collection before it creates the indexes. On a new database MongoDB could answer "ok" and leave a declared index out.

- [#631](https://github.com/radoslavirha/homelab-apps/pull/631) [`414dc12`](https://github.com/radoslavirha/homelab-apps/commit/414dc12fca63530fad6c46e61b8c634a2ac02be7) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Remove the unused dependency `@swc/helpers`.

## 0.4.5

### Patch Changes

- [#620](https://github.com/radoslavirha/homelab-apps/pull/620) [`7cc4a60`](https://github.com/radoslavirha/homelab-apps/commit/7cc4a601f8dc1c059538c94ede84b2386a2a7da8) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `PostgresMigrator.up()` applies nothing when the migrations folder does not exist, as `pending()` and `verify()` already did, instead of failing with `ENOENT`.

- [#608](https://github.com/radoslavirha/homelab-apps/pull/608) [`55de346`](https://github.com/radoslavirha/homelab-apps/commit/55de346a0f0a61dcb15e61bfa2259afed624c656) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update the toolkit-hub packages. `@radoslavirha/redaction` 0.5.0 censors exactly what a selector names, and `redactPaths` describes the selectors itself instead of naming a library.

## 0.4.4

### Patch Changes

- [#591](https://github.com/radoslavirha/homelab-apps/pull/591) [`6c7619e`](https://github.com/radoslavirha/homelab-apps/commit/6c7619e5694e1f416971a12b3b29ea55cd2f9dfe) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update the toolkit-hub packages, among them `@radoslavirha/tsed-platform` 7.0.0 and `@radoslavirha/tsed-mongoose` 6.0.0, and axios 1.23.0. The new configuration key `errorDetails` (default `false`) puts message and stack into every error answer. Without it an unexpected error answers only `InternalServerError`, in local runs too. An error named `MongooseError` or `MongoError` answers 500 instead of 400, validation errors no longer repeat the rejected value, and an error in a log line gives name, message and stack only. `mongodb.enabled` is now required where MongoDB is configured.

## 0.4.3

### Patch Changes

- [#557](https://github.com/radoslavirha/homelab-apps/pull/557) [`37515c0`](https://github.com/radoslavirha/homelab-apps/commit/37515c0542daba84c3bea92463966ead77b1b76c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies: the latest toolkit-hub packages, Ts.ED 8.53.2, mongoose 9.13.6 (security), OpenTelemetry JS 3.2 / 0.303, axios 1.22.0, jose 6.3.1, mqtt 5.18.1, `@modelcontextprotocol/server` 2.6.0, react-router-dom 7.18.8, vite 8.4.5 and other patch and minor releases. The refreshed lockfile also brings the fixed versions of hono, ws, cross-spawn and glob.

## 0.4.2

### Patch Changes

- [#529](https://github.com/radoslavirha/homelab-apps/pull/529) [`cdd1962`](https://github.com/radoslavirha/homelab-apps/commit/cdd1962ec364da4064510ae0d96a58cd3eae0218) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Bump toolkit-hub packages to their latest releases: `@radoslavirha/tsed-logger` 0.8.2 (the logged error response body no longer carries the request query string), `@radoslavirha/tsed-configuration` 0.11.5, `@radoslavirha/tsed-platform` 6.0.11 and `@radoslavirha/tsed-swagger` 9.1.26.

## 0.4.1

### Patch Changes

- [#497](https://github.com/radoslavirha/homelab-apps/pull/497) [`f749745`](https://github.com/radoslavirha/homelab-apps/commit/f7497451b918bef6acab8588d2fbedd7e562505a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Tests run against MongoDB 8.2 (the production major) through the shared `@radoslavirha/config-vitest/mongo-setup` global setup instead of `@tsed/testcontainers-mongo`'s `mongo:6.0.1`.

## 0.4.0

### Minor Changes

- [#493](https://github.com/radoslavirha/homelab-apps/pull/493) [`29006fd`](https://github.com/radoslavirha/homelab-apps/commit/29006fd481c271364e2eeb5355b6913ed1d85b6d) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Add `MigrationCommandRunner` and `CommandInjectorLogger`: the shared `migrate up` command entry point (argv parsing, exit codes, injector logger swap, load, run, teardown).

- [#493](https://github.com/radoslavirha/homelab-apps/pull/493) [`29006fd`](https://github.com/radoslavirha/homelab-apps/commit/29006fd481c271364e2eeb5355b6913ed1d85b6d) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A missing migrations folder reads as holding no migrations and emits `MigrationEventType.FolderMissing`, instead of failing with `ENOENT`. `MigrationsBootStep` passes its events to `createMigrator(events)` and logs that event as a warning.

## 0.3.0

### Minor Changes

- [#488](https://github.com/radoslavirha/homelab-apps/pull/488) [`91be48b`](https://github.com/radoslavirha/homelab-apps/commit/91be48bf6263e09a7820f0d9c3ee709b26d1471c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Add the `/postgres` engine (`PostgresMigrator` on node-pg-migrate) and the `Reconciler` contract: the boot step's `createReconcilers()` replaces `reconcile()`, `APPLY` applies every reconciler and `VERIFY` checks them, failing boot with `ReconcileDriftError` on drift. `MongoIndexReconciler` takes its models in the constructor and gains `check()`; `ensureDeclaredIndexes()` is removed.

### Patch Changes

- [#486](https://github.com/radoslavirha/homelab-apps/pull/486) [`61811d2`](https://github.com/radoslavirha/homelab-apps/commit/61811d2aeb60f7695458ee47038cb9702a1727af) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Docs: the migration command does not call the boot step's `apply()`; it runs the engine through a service it shares with the boot step.

## 0.2.1

### Patch Changes

- [#484](https://github.com/radoslavirha/homelab-apps/pull/484) [`e98adce`](https://github.com/radoslavirha/homelab-apps/commit/e98adceb80ca83071233a20732446a7b6e718ccf) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Tests for the lease lock and the order check; coverage thresholds raised to match.

## 0.2.0

### Minor Changes

- [#478](https://github.com/radoslavirha/homelab-apps/pull/478) [`c4339fb`](https://github.com/radoslavirha/homelab-apps/commit/c4339fb55dbf7116b71a2169c217c0b03e7f833f) Thanks [@radoslavirha](https://github.com/radoslavirha)! - New package: forward-only database migrations for Ts.ED apps, with a MongoDB engine on umzug (lease lock, order check, create-only index reconcile) and a boot step that applies or verifies.
