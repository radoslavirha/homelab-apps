---
type: component
component: "@radoslavirha/tsed-migrations"
description: "Forward-only database migrations for Ts.ED apps: a MongoDB and a PostgreSQL engine behind one contract, reconcilers for declared state, a boot step that applies or verifies, and what an app needs for its `migrate up` command."
tags: [migrations, tsed, mongodb, mongoose, postgres]
---

# @radoslavirha/tsed-migrations

Forward-only migrations for Ts.ED apps. A Kubernetes Job applies them before each deploy
(`dist/cli.js migrate up`); deployed pods only verify at boot. Nothing here has a `down`.

The engines have entries of their own, `/mongodb` and `/postgres`. Their drivers and runners are optional peers, so an
app installs only those of the engine it imports.

## 🚀 Quick Reference for AI Agents

**1. A migration** is one file in the app's migrations folder (e.g. `src/migrations/mongo/`),
named so it sorts after every existing one. It uses the raw driver and literals, never the
app's models, DTOs or enums: it is frozen history.

```ts
// src/migrations/mongo/2026.12.10T00.00.00.orders-add-archived.ts
import type { MongoMigrationParams } from '@radoslavirha/tsed-migrations/mongodb';

interface OrderAtThisMigration { number: string; archived?: boolean }

export const up = async ({ context: db }: MongoMigrationParams): Promise<void> => {
    // The filter makes it resumable: MongoDB runs standalone, with no transactions.
    await db.collection<OrderAtThisMigration>('orders').updateMany(
        { archived: { $exists: false } },
        { $set: { archived: false } }
    );
};
```

**2. Configuration**, additive, so an older config still parses:

```ts
import { MigrationsConfigSchema } from '@radoslavirha/tsed-migrations';

export const ConfigSchema = BaseConfig.extend({
    migrations: MigrationsConfigSchema.prefault({})
});
```

**3. One app service** creates the engine and the reconcilers, for the boot step and the command alike:

```ts
@Service()
@Scope(ProviderScope.SINGLETON)
export class MongoMigrationsService {
    public constructor(@Inject(OrderMongoDTO) private readonly orders: MongooseModel<OrderMongoDTO>) {}

    public createMigrator(): Migrator {
        return new MongoMigrator({ db: this.orders.db.db!, directory: DIRECTORY });
    }

    public createReconcilers(): Reconciler[] {
        return [new MongoIndexReconciler([this.orders])];
    }
}
```

**4. The boot step** is one subclass of `MigrationsBootStep` that takes both from that service; its JSDoc has the full
example. In `APPLY` it applies, in `VERIFY` it only checks.

**5. The command** applies with `MigrationApplier`, whatever the mode says, and adds the app's own telemetry around it:

```ts
@Injectable()
@Scope(ProviderScope.SINGLETON)
export class MigrateCommand {
    public constructor(private readonly logger: Logger, private readonly migrations: MongoMigrationsService) {}

    public up(): Promise<MigrationRunResult> {
        return new MigrationApplier(this.logger, this.migrations.createMigrator(), this.migrations.createReconcilers()).apply();
    }
}
```

**The command must not register the boot step.** `injector().load()` runs the `$onInit` of every registered provider, so
in `VERIFY` the command would refuse to start before it applied anything.

**6. The command entry point** (`src/cli.ts`, built to `dist/cli.js`) hands everything but the
imports to `MigrationCommandRunner`:

```ts
import { openTelemetry } from '@radoslavirha/otel';
import { MigrationCommandRunner } from '@radoslavirha/tsed-migrations';
import '@tsed/mongoose';
import { MigrateCommand } from './commands/MigrateCommand.js';
import './providers/CommandLoggerProvider.js';

const runner = new MigrationCommandRunner({
    command: MigrateCommand,
    beforeLoad: () => { /* e.g. set the mongoose connection settings */ },
    shutdown: () => openTelemetry.shutdown()
});
process.exit(await runner.run(process.argv.slice(2)));
```

- It accepts `migrate up` and nothing else. Exit codes: `0` done, `1` failed, `2` usage.
- It sets `process.exitCode = 1` before `load()`: `@tsed/mongoose` ends a failed connection with a
  bare `process.exit()`, which would otherwise report success to the Job.
- It swaps the injector logger for `CommandInjectorLogger` before `load()`, so Ts.ED's own lines
  go through the app's `Logger` at info and above. `MongooseService` logs the connection options,
  password included, at debug, and the swap drops debug.
- `cli.ts` imports only what the command needs: never `Server.ts`, the HTTP providers, the auth
  provider or the boot step. Its logger provider builds the `Logger` from `config.logger` alone,
  with no request context.

## Events and log lines

Each engine reports its run through `migrator.events`. Boot step and `MigrationApplier` listen there and log under
`event: DB_MIGRATION`; subscribe to add telemetry of the app. A listener that throws fails the run, so only record in it.

- **A failure is not logged here,** it is rethrown: `MigrationCommandRunner` logs it for the command, Ts.ED at boot.
- **The first error wins.** When the database goes away during a migration, giving the lock back or rolling back fails as
  well. The caller gets the error of the migration; the other one is thrown only when the run itself succeeded.
- **A missing migrations folder holds no migrations.** An app with none yet keeps an empty folder with a `.gitkeep`, and
  the build emits no folder for it, so this is a warning and no failure. A wrong `directory` looks the same.

## Reconcilers

State the code or config declares and no migration records (Mongo indexes from decorators, a row
or an index per configured item) is a `Reconciler`: `apply()` creates what is missing, idempotent
and create-only; `check()` is read-only and returns the `ReconcileDrift` it finds.

- The Job applies them (the command, after `up()`); a pod in `APPLY` applies them at boot.
- A pod in `VERIFY` only checks them. Any drift fails boot with `ReconcileDriftError`, as a
  database that is behind fails with `MigrationsBehindError`. A `VERIFY` pod runs no DDL.
- Extra state, such as an index a newer release created, is not drift: only missing or different
  state is, the same rule as "a database ahead is accepted".

`/mongodb` ships `MongoIndexReconciler(models)`: `apply()` awaits `init()`, then `createIndexes()`
per model and never drops; `check()` reports what mongoose's `diffIndexes()` would create. `init()`
comes first because mongoose creates a new model's collection in the background, and MongoDB can
lose an index that is requested at the same moment. `/postgres` ships none: Postgres has no
declared-index metadata to read, so apps write their own.

## How the MongoDB engine behaves

- **Names** are the file's basename without extension, so `dist/x.js` and `src/x.ts` are the
  same migration. The name is what `migrations` records: never rename a merged migration.
- **Lock**: one lease document in `migrations_lock`. Taken by `insertOne`, an expired lease taken
  over by `findOneAndUpdate` on `expiresAt < now`, extended by a heartbeat, released by owner. A
  second runner waits (up to `waitTimeoutMs`, default 5 min) and then finds nothing pending.
  A runner whose lease was lost stops before its next migration.
- **Order check**: a pending migration that sorts before an applied one fails the run with
  `MigrationOrderError`; rename it to sort last.
- **Applied** is read from the `migrations` collection itself. `umzug.executed()` would hide
  records with no file, so a database that is ahead would look up to date.
- **Indexes**: `MongoIndexReconciler` (see *Reconcilers*). Dropping an index is a numbered
  migration. Run the app with mongoose `autoIndex: false`, or index builds race the process exit
  and a `VERIFY` pod builds indexes itself.
- **Driver types** come from mongoose's re-export (`import type { mongo } from 'mongoose'`), so
  they always match the driver mongoose loads. There is no direct `mongodb` dependency.

## How the PostgreSQL engine behaves

```ts
// src/migrations/postgres/1767225600000_documents-add-archived.ts
import type { MigrationBuilder } from 'node-pg-migrate';

export const up = (pgm: MigrationBuilder): void => {
    pgm.sql('ALTER TABLE documents ADD COLUMN archived boolean NOT NULL DEFAULT false');
};
```

```ts
new PostgresMigrator({ connection, directory }); // also: migrationsTable, lockTimeoutMs
```

- **Session**: each call runs on a `PostgresSession`, a `pg.Client` of its own and never one of the
  app's pool. `lock_timeout` (10 s by default) makes a migration that waits for a table lock fail
  instead of stalling the queries queued behind it. There is no statement timeout: a long migration
  is bounded by the Job's deadline. Use `PostgresSession` for the app's own reconcilers too: a bare
  `pg.Client` without an `error` listener ends the process when its connection drops.
- **`up()`** is node-pg-migrate's `runner` with `checkOrder`, `singleTransaction` (every pending
  migration commits together or none does) and `advisoryLockMode: 'wait'` on its default lock key.
  A second runner waits for the first, then finds nothing pending; `lock_timeout` bounds that wait
  too, and a runner that waits longer fails with "canceling statement due to lock timeout".
- **`pending()` and `verify()`** read the migrations table (`pgmigrations`) directly and run the
  same order check as the MongoDB engine.
- **Names** are the basename without extension, as in the MongoDB engine. The runner sorts by the
  leading timestamp: keep every prefix one width (`node-pg-migrate create` writes `Date.now()`).
- **Events**: `RunFinished` and `RunFailed` only; the runner reports nothing per migration.

## Pitfalls

- Do not import app code into a migration, and do not call `syncIndexes()`: it drops indexes.
- A migration interrupted mid-way is re-run from the start next time: write it idempotent.
