import type { MongoMigrationParams } from '@radoslavirha/tsed-migrations/mongodb';

/**
 * Baseline: changes nothing. The schema this release declares already matches both deployed
 * databases (checked read-only on 2026-12-06: `qr_codes` has `_id_`, `slug_1` unique, `type_1`,
 * `active_1`). Its record in `migrations` proves the path end to end, from the Job to the database.
 *
 * Migrations are frozen history: raw driver and literals only, never the app's models, DTOs or
 * enums (enforced by the `src/migrations/**` lint override).
 */
export const up: (params: MongoMigrationParams) => Promise<void> = async () => {
    // Nothing to change.
};
