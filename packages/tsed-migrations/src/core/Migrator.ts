import type { MigrationRunResult } from './MigrationRunResult.js';
import type { MigrationVerifyResult } from './MigrationVerifyResult.js';

/** What every engine offers, whatever the database. Forward-only: there is no `down` (spec D2). */
export interface Migrator {
    /** Applies every pending migration, in name order, under the engine's lock. */
    up(): Promise<MigrationRunResult>;
    /** Names of the migrations bundled with this release and not yet recorded as applied. */
    pending(): Promise<string[]>;
    /**
     * Applies nothing. Throws `MigrationsBehindError` when a bundled migration is not applied;
     * a database that is ahead (applied migrations this release does not know) is accepted.
     */
    verify(): Promise<MigrationVerifyResult>;
}
