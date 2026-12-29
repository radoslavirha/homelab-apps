import { PostgresSession } from '@radoslavirha/tsed-migrations/postgres';
import type pg from 'pg';
import type { AdvisoryLock } from './AdvisoryLock.js';

/** The session of the reconcilers: that of the migrations, plus an advisory lock around a whole reconcile. */
export class MigrationSession extends PostgresSession {
    /**
     * {@link run}, holding the session-level advisory `lock` for the whole call. A second reconcile
     * that waits longer for it than the session's `lock_timeout` fails rather than queueing.
     *
     * The error of `work` wins over a failure to give the lock back. Postgres frees the lock
     * anyway when the session ends.
     */
    public locked<T>(lock: AdvisoryLock, work: (client: pg.Client) => Promise<T>): Promise<T> {
        return this.run(async (client) => {
            const unlock = () => client.query('SELECT pg_advisory_unlock($1, $2)', [lock.namespace, lock.key]);
            let result: T;

            await client.query('SELECT pg_advisory_lock($1, $2)', [lock.namespace, lock.key]);

            try {
                result = await work(client);
            } catch (error) {
                await unlock().catch(() => undefined);
                throw error;
            }

            await unlock();

            return result;
        });
    }
}
