import type { ClientConfig } from 'pg';

export interface PostgresMigratorOptions {
    /**
     * Where the migration session connects. Every call opens a `PostgresSession` of its own, so
     * the settings it makes never reach the app's pool.
     */
    readonly connection: ClientConfig;
    /** Absolute path of the folder holding the migration files. */
    readonly directory: string;
    /** Where applied migrations are recorded. Default `pgmigrations`, node-pg-migrate's own default. */
    readonly migrationsTable?: string;
    /** `lock_timeout` of the migration session, in milliseconds. Default `PostgresSession.DEFAULT_LOCK_TIMEOUT_MS`. */
    readonly lockTimeoutMs?: number;
}
