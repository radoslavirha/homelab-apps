import { PostgresMigrator } from '@radoslavirha/tsed-migrations/postgres';
import pg from 'pg';
import type { AdvisoryLock } from './AdvisoryLock.js';

/**
 * A dedicated session for the reconcilers, set up as `PostgresMigrator` sets up its own:
 * `lock_timeout`, so DDL waiting for a table lock fails instead of blocking the queries queued
 * behind it, and `statement_timeout = 0`, so an HNSW build is bounded by the Job's deadline
 * rather than the pool's request timeout. Neither setting reaches the app's pool.
 *
 * `lock_timeout` bounds the wait for an advisory lock too: a second reconcile that waits longer
 * than that for {@link locked}'s lock fails rather than queueing.
 */
export class MigrationSession {
    public constructor(
        private readonly connection: pg.ClientConfig,
        private readonly lockTimeoutMs: number = PostgresMigrator.DEFAULT_LOCK_TIMEOUT_MS
    ) {}

    /** Runs `work` on a new client, ended afterwards. */
    public async run<T>(work: (client: pg.Client) => Promise<T>): Promise<T> {
        const client = new pg.Client(this.connection);

        await client.connect();

        try {
            await client.query(
                "SELECT set_config('lock_timeout', $1, false), set_config('statement_timeout', '0', false)",
                [`${this.lockTimeoutMs}ms`]
            );

            return await work(client);
        } finally {
            await client.end();
        }
    }

    /** {@link run}, holding the session-level advisory `lock` for the whole call. */
    public locked<T>(lock: AdvisoryLock, work: (client: pg.Client) => Promise<T>): Promise<T> {
        return this.run(async (client) => {
            await client.query('SELECT pg_advisory_lock($1, $2)', [lock.namespace, lock.key]);

            try {
                return await work(client);
            } finally {
                await client.query('SELECT pg_advisory_unlock($1, $2)', [lock.namespace, lock.key]);
            }
        });
    }
}
