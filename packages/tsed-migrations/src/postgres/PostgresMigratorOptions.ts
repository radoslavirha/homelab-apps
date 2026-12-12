import type { ClientConfig } from 'pg';
import type { MigrationEvents } from '../core/MigrationEvents.js';

export interface PostgresMigratorOptions {
    /**
     * Where the migration session connects. `PostgresMigrator` opens a client of its own per call
     * and ends it afterwards, so the session settings it makes never reach the app's pool.
     */
    readonly connection: ClientConfig;
    /** Absolute path of the folder holding the migration files. */
    readonly directory: string;
    /** Where applied migrations are recorded. Default `pgmigrations`, node-pg-migrate's own default. */
    readonly migrationsTable?: string;
    /**
     * `lock_timeout` of the migration session, in milliseconds. Default
     * `PostgresMigrator.DEFAULT_LOCK_TIMEOUT_MS`.
     */
    readonly lockTimeoutMs?: number;
    /** Receives the run's events. */
    readonly events?: MigrationEvents;
}
