import { PlatformTest } from '@tsed/platform-http/testing';
import type pg from 'pg';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { LOCK_MIGRATE } from './AdvisoryLock.js';
import { MigrationSession } from './MigrationSession.js';
import { PostgresConnectionOptions } from './PostgresConnectionOptions.js';

describe('MigrationSession (integration)', () => {
    let connection: pg.ClientConfig;

    const disconnect = (client: pg.Client) => client.query('SELECT pg_terminate_backend(pg_backend_pid())');

    beforeEach(() => PlatformTest.create());
    beforeEach(() => {
        connection = PlatformTest.get<PostgresConnectionOptions>(PostgresConnectionOptions).client();
    });
    afterEach(() => PlatformTest.reset());

    it('locked() keeps a second session out until the work is done', async () => {
        expect.assertions(2);
        const session = new MigrationSession(connection, 100);

        await session.locked(LOCK_MIGRATE, async () => {
            await expect(session.locked(LOCK_MIGRATE, () => Promise.resolve())).rejects.toThrow('lock timeout');
        });

        await expect(session.locked(LOCK_MIGRATE, () => Promise.resolve('done'))).resolves.toBe('done');
    });

    it('locked() gives the lock back when the work fails', async () => {
        expect.assertions(2);
        const session = new MigrationSession(connection, 100);

        await expect(session.locked(LOCK_MIGRATE, () => Promise.reject(new Error('failed')))).rejects.toThrow('failed');

        await expect(session.locked(LOCK_MIGRATE, () => Promise.resolve('done'))).resolves.toBe('done');
    });

    it('locked() fails with the error of the work when the lock cannot be given back either', async () => {
        expect.assertions(1);

        await expect(new MigrationSession(connection).locked(LOCK_MIGRATE, disconnect))
            .rejects.toThrow('terminating connection due to administrator command');
    });

    it('locked() fails when only the lock cannot be given back', async () => {
        expect.assertions(1);

        await expect(new MigrationSession(connection).locked(LOCK_MIGRATE, (client) => disconnect(client).catch(() => undefined)))
            .rejects.toThrow();
    });
});
