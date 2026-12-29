import type pg from 'pg';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { TestPostgres } from '../test/TestPostgres.js';
import { PostgresSession } from './PostgresSession.js';

describe('PostgresSession (real Postgres)', () => {
    let database: TestPostgres;

    const pid = async (client: pg.Client): Promise<number> =>
        (await client.query<{ pid: number }>('SELECT pg_backend_pid() AS pid')).rows[0].pid;

    beforeEach(async () => {
        database = await TestPostgres.open();
    });
    afterEach(() => database.close());

    it.each([
        { name: 'the default', lockTimeoutMs: undefined, expected: '10s' },
        { name: 'the given one', lockTimeoutMs: 250, expected: '250ms' }
    ])('Should set $name as lock timeout and no statement timeout', async ({ lockTimeoutMs, expected }) => {
        expect.assertions(1);
        const session = new PostgresSession(database.connection, lockTimeoutMs);

        const settings = await session.run((client) => client.query(
            "SELECT current_setting('lock_timeout') AS lock, current_setting('statement_timeout') AS statement"
        ));

        expect(settings.rows).toEqual([{ lock: expected, statement: '0' }]);
    });

    it('Should end the client, also when the work fails', async () => {
        expect.assertions(2);
        const session = new PostgresSession(database.connection);
        let used: pg.Client | undefined;

        await expect(session.run((client) => {
            used = client;

            return Promise.reject(new Error('failed'));
        })).rejects.toThrow('failed');

        await expect(used?.query('SELECT 1')).rejects.toThrow(/closed/);
    });

    it('Should fail the running query when the server ends the connection', async () => {
        expect.assertions(1);

        await expect(new PostgresSession(database.connection).run((client) =>
            client.query('SELECT pg_terminate_backend(pg_backend_pid())'))).rejects.toThrow('terminating connection');
    });

    it('Should fail the next query when the server ends the connection between two', async () => {
        expect.assertions(1);
        const other = await database.connect();

        try {
            await expect(new PostgresSession(database.connection).run(async (client) => {
                const ended = new Promise((resolve) => client.once('end', resolve));

                await other.query('SELECT pg_terminate_backend($1)', [await pid(client)]);
                await ended;
                await client.query('SELECT 1');
            })).rejects.toThrow(/connection/);
        } finally {
            await other.end();
        }
    });
});
