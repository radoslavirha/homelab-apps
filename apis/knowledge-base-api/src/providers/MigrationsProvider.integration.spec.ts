import path from 'node:path';
import { Logger } from '@radoslavirha/tsed-logger';
import { MigrationMode, MigrationsBehindError, ReconcileDriftError } from '@radoslavirha/tsed-migrations';
import { PostgresMigrator } from '@radoslavirha/tsed-migrations/postgres';
import { PlatformTest } from '@tsed/platform-http/testing';
import pg from 'pg';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Server } from '../Server.js';
import { ConfigService } from '../services/ConfigService.js';
import { PostgresMigrationsService } from '../services/PostgresMigrationsService.js';
import { PostgresConnectionOptions } from '../storage/postgres/PostgresConnectionOptions.js';
import { PostgresService } from '../storage/postgres/PostgresService.js';
import { MigrationsProvider } from './MigrationsProvider.js';

const MIGRATIONS = ['1791979200000_initial', '1796342400000_documents-computed', '1796688000000_document-links', '1796774400000_chunks-version', '1798329600000_document-links-target-hash', '1798372800000_document-links-dependency'];
const LATEST = MIGRATIONS[MIGRATIONS.length - 1];

/** Builds a second boot step with the given mode; `PlatformTest.invoke` runs its `$onInit`, as the platform does at boot. */
const boot = (mode: MigrationMode): Promise<MigrationsProvider> => {
    const configService = PlatformTest.get<ConfigService>(ConfigService);
    const config = { ...configService.config, migrations: { mode } };

    return PlatformTest.invoke<MigrationsProvider>(MigrationsProvider, [{ token: ConfigService, use: { config } }]);
};

describe('MigrationsProvider (integration)', () => {
    let postgres: PostgresService;
    let connection: pg.ClientConfig;
    let removed: { name: string; run_on: string } | undefined;

    const applied = async (): Promise<string[]> =>
        (await postgres.query<{ name: string }>('SELECT name FROM pgmigrations ORDER BY id')).rows.map((row) => row.name);

    /**
     * Forgets the latest migration was applied, as a database one release behind looks; put back after the test.
     * `run_on` travels as text: a `Date` keeps milliseconds only, and the row would sort before the one it follows.
     */
    const forgetLatest = async (): Promise<void> => {
        removed = (await postgres.query<{ name: string; run_on: string }>('DELETE FROM pgmigrations WHERE name = $1 RETURNING name, run_on::text', [LATEST])).rows[0];
    };

    // Creating the platform builds the provider and runs its `$onInit` in the default mode, APPLY.
    beforeEach(async () => {
        await PlatformTest.create();
        postgres = PlatformTest.get<PostgresService>(PostgresService);
        connection = PlatformTest.get<PostgresConnectionOptions>(PostgresConnectionOptions).client();
    });
    // Put back on a client of its own: a platform would migrate the forgotten migration again on creation.
    afterEach(async () => {
        await PlatformTest.reset();

        if (removed) {
            const client = new pg.Client(connection);

            await client.connect();
            await client.query('INSERT INTO pgmigrations (name, run_on) VALUES ($1, $2::timestamp)', [removed.name, removed.run_on]);
            await client.end();
            removed = undefined;
        }
    });

    it('APPLY (the default) applies the migrations, then creates the model index and the knowledge base row', async () => {
        expect.assertions(3);

        expect(await applied()).toEqual(MIGRATIONS);
        expect((await postgres.query("SELECT 1 FROM pg_indexes WHERE tablename = 'embeddings' AND indexdef LIKE '%test-embed:v1%'")).rowCount).toBe(1);
        expect((await postgres.query<{ id: string }>('SELECT id FROM knowledge_bases')).rows.map((row) => row.id)).toEqual(['development']);
    });

    it('VERIFY boots on an up-to-date database', async () => {
        expect.assertions(1);

        await expect(boot(MigrationMode.Verify)).resolves.toBeInstanceOf(MigrationsProvider);
    });

    it('VERIFY boots without a migrations folder, and warns with the folder', async () => {
        expect.assertions(2);
        const directory = path.join(PostgresMigrationsService.DIRECTORY, 'missing');
        vi.spyOn(PlatformTest.get<PostgresMigrationsService>(PostgresMigrationsService), 'createMigrator')
            .mockImplementation(() => new PostgresMigrator({ connection, directory }));
        const warn = vi.spyOn(PlatformTest.get<Logger>(Logger), 'warn');

        await expect(boot(MigrationMode.Verify)).resolves.toBeInstanceOf(MigrationsProvider);

        expect(warn).toHaveBeenCalledExactlyOnceWith('The migrations folder does not exist; read as holding none.', { event: 'DB_MIGRATION', directory });
    });

    it('VERIFY refuses a database that is behind, and applies nothing', async () => {
        expect.assertions(3);
        await forgetLatest();

        const booting = boot(MigrationMode.Verify);

        await expect(booting).rejects.toBeInstanceOf(MigrationsBehindError);
        await expect(booting).rejects.toMatchObject({ pending: [LATEST] });
        expect(await applied()).toEqual(MIGRATIONS.slice(0, -1));
    });

    it('VERIFY accepts a database that is ahead', async () => {
        expect.assertions(1);
        await postgres.query("INSERT INTO pgmigrations (name, run_on) VALUES ('1799999999999_future', now())");

        try {
            await expect(boot(MigrationMode.Verify)).resolves.toBeInstanceOf(MigrationsProvider);
        } finally {
            await postgres.query("DELETE FROM pgmigrations WHERE name = '1799999999999_future'");
        }
    });

    it('VERIFY fails on a missing model index, and creates nothing', async () => {
        expect.assertions(3);
        const { rows: [{ name }] } = await postgres.query<{ name: string }>(
            "SELECT indexname AS name FROM pg_indexes WHERE tablename = 'embeddings' AND indexdef LIKE '%test-embed:v1%'"
        );

        await postgres.query(`DROP INDEX "${name}"`);

        const booting = boot(MigrationMode.Verify);

        await expect(booting).rejects.toBeInstanceOf(ReconcileDriftError);
        await expect(booting).rejects.toMatchObject({ drift: { 'model-indexes': [{ subject: 'test-embed:v1', detail: 'no HNSW index for 4 dimensions' }] } });
        expect((await postgres.query('SELECT 1 FROM pg_indexes WHERE indexname = $1', [name])).rowCount).toBe(0);
    });

    it('VERIFY fails on a changed text search configuration', async () => {
        expect.assertions(2);
        await postgres.query("UPDATE knowledge_bases SET ts_config = 'simple' WHERE id = 'development'");

        const booting = boot(MigrationMode.Verify);

        await expect(booting).rejects.toBeInstanceOf(ReconcileDriftError);
        await expect(booting).rejects.toMatchObject({
            drift: { 'knowledge-bases': [{ subject: 'development', detail: 'text search configuration is simple, configured english' }] }
        });
    });

    it('holds the server back: in VERIFY with a migration pending, the server never starts', async () => {
        expect.assertions(1);
        await forgetLatest();
        await PlatformTest.reset();

        const config = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(ConfigService.prototype), 'config')!.get!;

        vi.spyOn(ConfigService.prototype, 'config', 'get').mockImplementation(function (this: ConfigService) {
            return { ...config.call(this), migrations: { mode: MigrationMode.Verify } };
        });

        try {
            await expect(PlatformTest.bootstrap(Server)()).rejects.toBeInstanceOf(MigrationsBehindError);
        } finally {
            vi.restoreAllMocks();
        }
    });
});
