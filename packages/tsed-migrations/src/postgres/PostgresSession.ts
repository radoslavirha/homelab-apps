import pg from 'pg';

/**
 * A database session for migrations and reconcilers: a `pg.Client` of its own per call, ended
 * afterwards. Never a client of the app's pool, because the two settings below must not reach the
 * queries that serve requests:
 *
 * - `lock_timeout`: an `ALTER TABLE` that waits for a lock fails instead of blocking every query
 *   queued behind it. It bounds the wait for an advisory lock too.
 * - `statement_timeout = 0`: a long migration or index build is bounded by the deadline of the
 *   Job that runs it, not by a request timeout.
 */
export class PostgresSession {
    public static readonly DEFAULT_LOCK_TIMEOUT_MS = 10_000;

    public constructor(
        private readonly connection: pg.ClientConfig,
        private readonly lockTimeoutMs: number = PostgresSession.DEFAULT_LOCK_TIMEOUT_MS
    ) {}

    public async run<T>(work: (client: pg.Client) => Promise<T>): Promise<T> {
        const client = new pg.Client(this.connection);

        // Empty on purpose. A client without a listener ends the process when its connection drops.
        // `pg` also rejects the running query, or the next one, so `work` fails with the reason.
        client.on('error', () => undefined);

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
}
