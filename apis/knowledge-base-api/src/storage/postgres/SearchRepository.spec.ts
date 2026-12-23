import { StringUtils } from '@radoslavirha/utils';
import { PlatformTest } from '@tsed/platform-http/testing';
import pg from 'pg';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FullTextMatch } from '../../models/config/FullTextMatch.enum.js';
import { ConfigService } from '../../services/ConfigService.js';
import { TestSeed } from '../../test/TestSeed.js';
import { SearchHitDTO } from './dto/SearchHitDTO.js';
import { EmbeddingRepository } from './EmbeddingRepository.js';
import { SearchRepository } from './SearchRepository.js';
import { PostgresSql } from './PostgresSql.js';

const NO_FILTER = new Map<string, string[]>();

describe('SearchRepository', () => {
    let search: SearchRepository;
    let ids: Record<string, string>;

    beforeEach(PlatformTest.create);
    beforeEach(async () => {
        search = PlatformTest.get<SearchRepository>(SearchRepository);
        await TestSeed.truncateIndex();

        const configmap = await TestSeed.seedDocument(
            TestSeed.documentDTO('content/configmap.md', { metadata: { type: 'gotcha', repos: ['homelab'], superseded_by: '/new.md' } }),
            [TestSeed.chunkDTO(0, 'Fact', 'A pod keeps the environment it booted with after a ConfigMap edit.')]
        );
        const traefik = await TestSeed.seedDocument(
            TestSeed.documentDTO('content/traefik/spec.md', { metadata: { status: 'deprecated', repos: ['homelab', 'homelab-apps'] } }),
            [TestSeed.chunkDTO(0, 'Scope', 'The kubelet probes Traefik on port 8080.')]
        );
        const successor = await TestSeed.seedDocument(
            TestSeed.documentDTO('content/new.md', { metadata: { status: 'stable' } }),
            [TestSeed.chunkDTO(0, 'Decision', 'Restart the pod after editing a ConfigMap.')]
        );

        ids = { configmap: configmap.Fact, traefik: traefik.Scope, successor: successor.Decision };
        await PlatformTest.get<EmbeddingRepository>(EmbeddingRepository).insert('test-embed:v1', [
            { chunkId: ids.configmap, vector: [1, 0, 0, 0] },
            { chunkId: ids.traefik, vector: [0, 1, 0, 0] },
            { chunkId: ids.successor, vector: [0.9, 0.1, 0, 0] }
        ]);
    });
    afterEach(PlatformTest.reset);
    afterEach(() => vi.restoreAllMocks());

    describe('fullText', () => {
        it('matches any of the question\'s words, best rank first', async () => {
            expect.assertions(1);

            expect(await search.fullText(['development'], 'Why does my pod keep its old environment?', FullTextMatch.Any, NO_FILTER, 10))
                .toEqual([ids.configmap, ids.successor]);
        });

        it('needs every word with ALL, so a natural question finds nothing', async () => {
            expect.assertions(2);

            expect(await search.fullText(['development'], 'Why does my pod keep its old environment?', FullTextMatch.All, NO_FILTER, 10)).toEqual([]);
            expect(await search.fullText(['development'], 'kubelet probes', FullTextMatch.All, NO_FILTER, 10)).toEqual([ids.traefik]);
        });

        it('finds nothing for a question of stop words, rather than failing', async () => {
            expect.assertions(1);

            expect(await search.fullText(['development'], 'the of and', FullTextMatch.Any, NO_FILTER, 10)).toEqual([]);
        });

        it('keeps to chunks the given model has no vector for, when asked', async () => {
            expect.assertions(2);

            const pending = await TestSeed.seedDocument(TestSeed.documentDTO('content/pending.md'), [TestSeed.chunkDTO(0, 'Fact', 'The pod waits for its vector.')]);

            expect(await search.fullText(['development'], 'pod', FullTextMatch.Any, NO_FILTER, 10, 'test-embed:v1')).toEqual([pending.Fact]);
            expect(await search.fullText(['development'], 'pod', FullTextMatch.Any, NO_FILTER, 10, 'other-model:v1'))
                .toEqual(expect.arrayContaining([ids.configmap, ids.successor, pending.Fact]));
        });

        it('searches only the given knowledge bases and honours the metadata filter', async () => {
            expect.assertions(2);

            expect(await search.fullText(['other'], 'pod', FullTextMatch.Any, NO_FILTER, 10)).toEqual([]);
            expect(await search.fullText(['development'], 'pod configmap', FullTextMatch.Any, new Map([['type', ['gotcha']]]), 10)).toEqual([ids.configmap]);
        });
    });

    describe('vector', () => {
        it('returns the nearest chunks first, under the given model only', async () => {
            expect.assertions(2);

            const model = PlatformTest.get<ConfigService>(ConfigService).config.embeddings.models[0];

            expect(await search.vector(['development'], model, [1, 0, 0, 0], NO_FILTER, 10)).toEqual([ids.configmap, ids.successor, ids.traefik]);
            expect(await search.vector(['development'], { ...model, name: 'other:1b' }, [1, 0, 0, 0], NO_FILTER, 10)).toEqual([]);
        });

        it('is answered from the model\'s partial HNSW index, which needs the cast and the literal model name', async () => {
            expect.assertions(1);

            const model = PlatformTest.get<ConfigService>(ConfigService).config.embeddings.models[0];
            const plans: string[] = [];
            const query = pg.Client.prototype.query as unknown as (this: pg.Client, ...args: unknown[]) => Promise<pg.QueryResult>;

            // Explains the vector query as it is sent, inside its own transaction and settings. On
            // tables this small the planner would rather join and sort; with sorting and sequential
            // scans priced out, only the ordered HNSW scan answers `ORDER BY distance` cheaply — and
            // only if the query still matches the index's cast and predicate.
            vi.spyOn(pg.Client.prototype, 'query').mockImplementation(async function (this: pg.Client, ...args: unknown[]) {
                const [text, values] = args as [string, unknown[]];

                if (StringUtils.isString(text) && text.includes('<=>') && !text.startsWith('EXPLAIN')) {
                    await query.call(this, 'SET LOCAL enable_seqscan = off');
                    await query.call(this, 'SET LOCAL enable_sort = off');
                    const { rows } = await query.call(this, `EXPLAIN ${text}`, values);

                    plans.push(rows.map((row) => String(row['QUERY PLAN'])).join('\n'));
                }

                return query.apply(this, args);
            } as never);

            await search.vector(['development'], model, [1, 0, 0, 0], NO_FILTER, 10);

            expect(plans.join('\n')).toContain(`Index Scan using ${PostgresSql.modelIndexName(model.name, model.dimensions)}`);
        });

        it('matches a filter value inside an array field', async () => {
            expect.assertions(1);

            const model = PlatformTest.get<ConfigService>(ConfigService).config.embeddings.models[0];

            expect(await search.vector(['development'], model, [1, 0, 0, 0], new Map([['repos', ['homelab-apps']]]), 10)).toEqual([ids.traefik]);
        });
    });

    describe('details', () => {
        it('reads hits as DTOs with a highlighted snippet, and the start of the chunk when no word matches', async () => {
            expect.assertions(3);

            const hits = await search.details([ids.configmap, ids.traefik], 'environment');
            const byId = new Map(hits.map((hit) => [hit.id, hit]));

            expect(hits[0]).toBeInstanceOf(SearchHitDTO);
            expect(byId.get(ids.configmap)?.snippet).toContain('**environment**');
            expect(byId.get(ids.traefik)?.snippet).toContain('The kubelet probes Traefik');
        });

        it('demotes a deprecated document and one naming its replacement in superseded_by, not the replacement', async () => {
            expect.assertions(1);

            const hits = await search.details([ids.configmap, ids.traefik, ids.successor], 'pod');

            expect(Object.fromEntries(hits.map((hit) => [hit.externalId, hit.demoted]))).toEqual({
                'content/configmap.md': true,
                'content/traefik/spec.md': true,
                'content/new.md': false
            });
        });

        it('reads superseded_by as a list too, and an empty or null value as absent', async () => {
            expect.assertions(1);

            const documents: [string, Record<string, unknown>][] = [
                ['content/list.md', { superseded_by: ['/new.md'] }],
                ['content/list-with-empty.md', { superseded_by: ['', '/new.md'] }],
                ['content/empty-list.md', { superseded_by: [] }],
                ['content/empty-items.md', { superseded_by: ['', null] }],
                ['content/empty.md', { superseded_by: '' }],
                ['content/null.md', { superseded_by: null }],
                ['content/draft.md', { status: 'draft' }]
            ];
            const seeded: string[] = [];

            for (const [id, metadata] of documents) {
                const chunks = await TestSeed.seedDocument(TestSeed.documentDTO(id, { metadata }), [TestSeed.chunkDTO(0, 'Fact', 'A pod.')]);

                seeded.push(chunks.Fact);
            }

            const hits = await search.details(seeded, 'pod');

            expect(Object.fromEntries(hits.map((hit) => [hit.externalId, hit.demoted]))).toEqual({
                'content/list.md': true,
                'content/list-with-empty.md': true,
                'content/empty-list.md': false,
                'content/empty-items.md': false,
                'content/empty.md': false,
                'content/null.md': false,
                'content/draft.md': false
            });
        });

        it('returns nothing for no ids', async () => {
            expect.assertions(1);

            expect(await search.details([], 'x')).toEqual([]);
        });
    });
});
