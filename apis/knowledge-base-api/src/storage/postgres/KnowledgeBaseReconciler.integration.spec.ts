import type { BaseLogger } from '@radoslavirha/tsed-logger';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfigService } from '../../services/ConfigService.js';
import { TestServers } from '../../test/TestServers.js';
import { KnowledgeBaseReconciler } from './KnowledgeBaseReconciler.js';
import { MigrationSession } from './MigrationSession.js';
import { PostgresConnectionOptions } from './PostgresConnectionOptions.js';
import { PostgresService } from './PostgresService.js';

describe('KnowledgeBaseReconciler (integration)', () => {
    let postgres: PostgresService;
    const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };

    beforeEach(async () => {
        await TestServers.indexed();
        postgres = PlatformTest.get<PostgresService>(PostgresService);
    });
    afterEach(() => PlatformTest.reset());

    const reconciler = (tsConfig: string, id?: string): KnowledgeBaseReconciler => new KnowledgeBaseReconciler(
        new MigrationSession(PlatformTest.get<PostgresConnectionOptions>(PostgresConnectionOptions).client()),
        PlatformTest.get<ConfigService>(ConfigService).config.knowledgeBases.map((kb) => ({ ...kb, id: id ?? kb.id, tsConfig })),
        logger as unknown as BaseLogger
    );

    const matches = async (config: string, word: string): Promise<number> => Number((await postgres.query<{ n: string }>(
        `SELECT count(*) AS n FROM chunks WHERE fts @@ to_tsquery('${config}', $1)`,
        [word]
    )).rows[0].n);

    it('is idempotent: a second run on a reconciled database changes nothing', async () => {
        expect.assertions(3);

        await reconciler('english').apply();

        expect(await matches('english', 'probes')).toBeGreaterThan(0);
        expect(logger.info).not.toHaveBeenCalledWith(expect.stringContaining('chunk vectors rewritten'), expect.anything());
        await expect(reconciler('english').check()).resolves.toEqual([]);
    });

    it('rewrites the full-text vectors of a knowledge base whose text search configuration changed', async () => {
        expect.assertions(3);

        // english stems "probes" to "probe"; simple keeps the word as written.
        expect(await matches('simple', 'probes')).toBe(0);

        await reconciler('simple').apply();

        expect(await matches('simple', 'probes')).toBeGreaterThan(0);
        expect((await postgres.query<{ ts_config: string }>("SELECT ts_config::text FROM knowledge_bases WHERE id = 'development'")).rows[0].ts_config).toBe('simple');
    });

    it('reports a changed text search configuration and a missing row as drift', async () => {
        expect.assertions(2);

        await expect(reconciler('simple').check()).resolves.toEqual([
            { subject: 'development', detail: 'text search configuration is english, configured simple' }
        ]);

        await expect(reconciler('english', 'added').check()).resolves.toEqual([{ subject: 'added', detail: 'no knowledge_bases row' }]);
    });

    it('refuses a text search configuration Postgres does not have', async () => {
        expect.assertions(1);

        await expect(reconciler('klingon').apply()).rejects.toThrow(/text search configuration "klingon" does not exist/);
    });

    it('fails with the reason when the server ends the connection during a write', async () => {
        expect.assertions(2);
        await postgres.query(`CREATE FUNCTION disconnect() RETURNS trigger LANGUAGE plpgsql AS
            $$ BEGIN PERFORM pg_terminate_backend(pg_backend_pid()); RETURN NEW; END $$`);
        await postgres.query('CREATE TRIGGER disconnect BEFORE UPDATE ON knowledge_bases FOR EACH ROW EXECUTE FUNCTION disconnect()');

        try {
            await expect(reconciler('simple').apply()).rejects.toThrow('terminating connection due to administrator command');

            await expect(reconciler('english').check()).resolves.toEqual([]);
        } finally {
            await postgres.query('DROP FUNCTION disconnect CASCADE');
        }
    });
});
