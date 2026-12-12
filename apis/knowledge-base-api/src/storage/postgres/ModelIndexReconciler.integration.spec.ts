import type { BaseLogger } from '@radoslavirha/tsed-logger';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EmbeddingModelConfig } from '../../models/config/EmbeddingsConfig.js';
import { ConfigService } from '../../services/ConfigService.js';
import { TestServers } from '../../test/TestServers.js';
import { MigrationSession } from './MigrationSession.js';
import { ModelIndexReconciler } from './ModelIndexReconciler.js';
import { PostgresConnectionOptions } from './PostgresConnectionOptions.js';
import { PostgresService } from './PostgresService.js';

describe('ModelIndexReconciler (integration)', () => {
    let postgres: PostgresService;
    const logger = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
    const second = { name: 'second:1b', documentTemplate: '{text}', queryTemplate: '{query}' };

    beforeEach(async () => {
        await TestServers.indexed();
        postgres = PlatformTest.get<PostgresService>(PostgresService);
    });
    afterEach(() => PlatformTest.reset());

    const reconciler = (models: readonly EmbeddingModelConfig[]): ModelIndexReconciler => new ModelIndexReconciler(
        new MigrationSession(PlatformTest.get<PostgresConnectionOptions>(PostgresConnectionOptions).client()),
        models,
        logger as unknown as BaseLogger
    );

    const indexesOf = async (model: string): Promise<string[]> => (await postgres.query<{ indexdef: string }>(
        'SELECT indexdef FROM pg_indexes WHERE tablename = $1 AND indexdef LIKE $2',
        ['embeddings', `%'${model}'%`]
    )).rows.map((row) => row.indexdef);

    it('creates the index of a model added to configuration, and then reports no drift', async () => {
        expect.assertions(3);

        await reconciler([{ ...second, dimensions: 8 }]).apply();

        const indexes = await indexesOf('second:1b');

        expect(indexes).toHaveLength(1);
        expect(indexes[0]).toContain('vector(8)');
        await expect(reconciler([{ ...second, dimensions: 8 }]).check()).resolves.toEqual([]);
    });

    it('reports a missing index as drift, and creates nothing', async () => {
        expect.assertions(2);

        // A model no other test indexes: the database is shared by the tests of this file.
        await expect(reconciler([{ ...second, name: 'third:1b', dimensions: 8 }]).check()).resolves.toEqual([
            { subject: 'third:1b', detail: 'no HNSW index for 8 dimensions' }
        ]);
        expect(await indexesOf('third:1b')).toEqual([]);
    });

    describe('a model whose dimensions changed', () => {
        it('reports the index left under the old dimension as drift', async () => {
            expect.assertions(1);

            await reconciler([{ ...second, dimensions: 8 }]).apply();

            await expect(reconciler([{ ...second, dimensions: 16 }]).check()).resolves.toEqual([
                { subject: 'second:1b', detail: 'no HNSW index for 16 dimensions' },
                { subject: 'second:1b', detail: expect.stringMatching(/^index .+ is for 8 dimensions, configured 16$/) }
            ]);
        });

        it('drops the index left under the old dimension when no vector of that size is stored', async () => {
            expect.assertions(3);

            // Configured with the wrong size first: nothing could be stored under it.
            await reconciler([{ ...second, dimensions: 8 }]).apply();
            await reconciler([{ ...second, dimensions: 16 }]).apply();

            const indexes = await indexesOf('second:1b');

            expect(indexes).toHaveLength(1);
            expect(indexes[0]).toContain('vector(16)');
            expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('Dropped the index'), expect.objectContaining({ model: 'second:1b' }));
        });

        it('refuses when vectors of the old size are stored, and says what to do', async () => {
            expect.assertions(2);

            // The indexed corpus holds 4-dimension vectors of test-embed:v1.
            const [model] = PlatformTest.get<ConfigService>(ConfigService).config.embeddings.models;

            await expect(reconciler([{ ...model, dimensions: 8 }]).apply()).rejects.toThrow(/cannot change under one name: add it as a new model entry/);
            expect(await indexesOf(model.name)).toEqual([expect.stringContaining('vector(4)')]);
        });
    });
});
