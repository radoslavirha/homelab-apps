import path from 'node:path';
import { Logger } from '@radoslavirha/tsed-logger';
import { PostgresMigrator } from '@radoslavirha/tsed-migrations/postgres';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PostgresMigrationsService } from '../services/PostgresMigrationsService.js';
import { PostgresConnectionOptions } from '../storage/postgres/PostgresConnectionOptions.js';
import { PostgresService } from '../storage/postgres/PostgresService.js';
import { MigrateCommand } from './MigrateCommand.js';

describe('MigrateCommand', () => {
    let command: MigrateCommand;
    let postgres: PostgresService;

    const hnswIndexes = async (): Promise<string[]> => (await postgres.query<{ indexname: string }>(
        "SELECT indexname FROM pg_indexes WHERE tablename = 'embeddings' AND indexdef LIKE '%hnsw%'"
    )).rows.map((row) => row.indexname);

    // The boot step (registered by `setupDatabase.ts`) has migrated this file's database already;
    // a first `up` on an empty one is `cli.integration.spec.ts`.
    beforeEach(async () => {
        await PlatformTest.create();
        command = PlatformTest.get<MigrateCommand>(MigrateCommand);
        postgres = PlatformTest.get<PostgresService>(PostgresService);
    });
    afterEach(() => PlatformTest.reset());

    it('up on a migrated database applies nothing, runs every reconciler and says so', async () => {
        expect.assertions(2);
        const info = vi.spyOn(PlatformTest.get<Logger>(Logger), 'info');

        await expect(command.up()).resolves.toEqual({ applied: [] });

        expect(info).toHaveBeenLastCalledWith('No pending migrations.', {
            event: 'DB_MIGRATION',
            migrations: [],
            reconciled: ['model-indexes', 'knowledge-bases']
        });
    });

    it('up without a migrations folder applies nothing and warns with the folder', async () => {
        expect.assertions(2);
        const directory = path.join(PostgresMigrationsService.DIRECTORY, 'missing');
        const connection = PlatformTest.get<PostgresConnectionOptions>(PostgresConnectionOptions).client();
        vi.spyOn(PlatformTest.get<PostgresMigrationsService>(PostgresMigrationsService), 'createMigrator')
            .mockImplementation((events) => new PostgresMigrator({ connection, directory, events }));
        const warn = vi.spyOn(PlatformTest.get<Logger>(Logger), 'warn');

        await expect(command.up()).resolves.toEqual({ applied: [] });

        expect(warn).toHaveBeenCalledWith('The migrations folder does not exist; read as holding none.', { event: 'DB_MIGRATION', directory });
    });

    it('up creates a missing HNSW index again', async () => {
        expect.assertions(2);
        const [index] = await hnswIndexes();

        await postgres.query(`DROP INDEX ${index}`);
        expect(await hnswIndexes()).toEqual([]);

        await command.up();

        expect(await hnswIndexes()).toEqual([index]);
    });
});
