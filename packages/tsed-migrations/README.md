---
type: component
component: "@radoslavirha/tsed-migrations"
description: "Forward-only database migrations for Ts.ED apps: an up/pending/verify contract, a MongoDB engine on umzug with a lease lock and an order check, a create-only index reconcile, and a boot step that applies or verifies."
tags: [migrations, tsed, mongodb, mongoose]
---

# @radoslavirha/tsed-migrations

Forward-only migrations for Ts.ED apps. A Kubernetes Job applies them before each deploy
(`dist/cli.js migrate up`); deployed pods only verify at boot. Nothing here has a `down`.

| Import | What |
| --- | --- |
| `@radoslavirha/tsed-migrations` | `src/core/` (no Ts.ED imports): `MigrationsConfigSchema`, `MigrationMode`, the `Migrator` contract, `MigrationEvents`, the errors. Plus `MigrationsBootStep`. |
| `@radoslavirha/tsed-migrations/mongodb` | `MongoMigrator` (umzug + `MongoDBStorage`), `MongoLeaseLock`, `MongoIndexReconciler`. `umzug` and `mongoose` are optional peers, needed only here. |

## 🚀 Quick Reference for AI Agents

**1. A migration** is one file in the app's migrations folder (e.g. `src/migrations/mongo/`),
named so it sorts after every existing one. It uses the raw driver and literals, never the
app's models, DTOs or enums: it is frozen history.

```ts
// src/migrations/mongo/2026.12.10T00.00.00.qr-codes-add-archived.ts
import type { MongoMigrationParams } from '@radoslavirha/tsed-migrations/mongodb';

interface QrCodeAtThisMigration { slug: string; archived?: boolean }

export const up = async ({ context: db }: MongoMigrationParams): Promise<void> => {
    // The filter makes it resumable: MongoDB runs standalone, with no transactions.
    await db.collection<QrCodeAtThisMigration>('qr_codes').updateMany(
        { archived: { $exists: false } },
        { $set: { archived: false } }
    );
};
```

**2. Configuration**, additive, so an older config still parses:

```ts
import { MigrationsConfigSchema } from '@radoslavirha/tsed-migrations';

export const ConfigSchema = BaseConfig.extend({
    migrations: MigrationsConfigSchema.prefault({}) // mode: APPLY (default) | VERIFY
});
```

**3. The boot step**: subclass `MigrationsBootStep` once in the app (its JSDoc has the full
example). `$onInit` runs `apply()` (migrations, then `reconcile()`) in `APPLY` and `verify()` in
`VERIFY`. The migration command does not use it: `injector().load()` runs every registered
provider's `$onInit`, so in `VERIFY` a command that registered the boot step would refuse to start
before applying anything. The command runs the engine's `up()` and the reconcile itself; put the
engine and the reconcile in one app service both use (qr-manager-api: `MongoMigrationsService`).

**4. Instrument** through `MigrationEvents` (run started, migration applied, run finished, run
failed), passed to the engine as `events`. This package does not depend on the app's telemetry.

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
- **Indexes**: `MongoIndexReconciler.ensureDeclaredIndexes(models)` awaits `createIndexes()` per
  model. It never drops; dropping an index is a numbered migration. Run the app's command with
  mongoose `autoIndex: false`, or index builds race the process exit.
- **Driver types** come from mongoose's re-export (`import type { mongo } from 'mongoose'`), so
  they always match the driver mongoose loads. There is no direct `mongodb` dependency.

## Pitfalls

- Do not import app code into a migration, and do not call `syncIndexes()`: it drops indexes.
- A listener on `MigrationEvents` that throws fails the run. Keep listeners to recording.
- A migration interrupted mid-way is re-run from the start next time: write it idempotent.
