import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DOCUMENT_CHANGE_VALUE_UNCHANGED, DOCUMENT_CHANGE_VALUE_UPSERT } from '../../otel/telemetry.js';
import { TestSeed } from '../../test/TestSeed.js';
import { DocumentDTO } from './dto/DocumentDTO.js';
import { DocumentListItemDTO } from './dto/DocumentListItemDTO.js';
import { DocumentRepository } from './DocumentRepository.js';
import { PostgresService } from './PostgresService.js';

describe('DocumentRepository', () => {
    let documents: DocumentRepository;
    let postgres: PostgresService;

    const chunkIds = async (externalId: string): Promise<string[]> => (await postgres.query<{ id: string }>(
        'SELECT c.id FROM chunks c JOIN documents d ON d.id = c.document_id WHERE d.external_id = $1 ORDER BY c.ord',
        [externalId]
    )).rows.map((row) => row.id);

    beforeEach(PlatformTest.create);
    beforeEach(async () => {
        documents = PlatformTest.get<DocumentRepository>(DocumentRepository);
        postgres = PlatformTest.get<PostgresService>(PostgresService);
        await TestSeed.truncateIndex();
    });
    afterEach(PlatformTest.reset);

    describe('upsert', () => {
        it('writes a new document and its chunks, with full-text vectors in the KB\'s language', async () => {
            expect.assertions(3);

            const change = await documents.upsert(TestSeed.documentDTO('raw/a.md', { title: 'Probes' }), 'english', [TestSeed.chunkDTO(0, 'Fact', 'The kubelet probes Traefik')]);

            expect(change).toBe(DOCUMENT_CHANGE_VALUE_UPSERT);
            expect(await chunkIds('raw/a.md')).toHaveLength(1);
            // "probes" stems to "probe" in english; the title is in the vector too.
            expect((await postgres.query("SELECT 1 FROM chunks WHERE fts @@ to_tsquery('english', 'probe')")).rowCount).toBe(1);
        });

        it('only bumps the version and url when content, fields and chunks are unchanged — whatever the metadata key order', async () => {
            expect.assertions(3);

            const chunks = [TestSeed.chunkDTO(0, 'A', 'alpha')];

            // The url names the commit, as a git permalink does, so it changes with the version.
            await documents.upsert(TestSeed.documentDTO('raw/a.md', { url: 'https://git.test/blob/c1/raw/a.md', metadata: { area: 'raw', type: 'gotcha' } }), 'english', chunks);
            const before = await chunkIds('raw/a.md');
            const change = await documents.upsert(TestSeed.documentDTO('raw/a.md', {
                version: 'c2',
                url: 'https://git.test/blob/c2/raw/a.md',
                metadata: { type: 'gotcha', area: 'raw' }
            }), 'english', chunks);

            expect(change).toBe(DOCUMENT_CHANGE_VALUE_UNCHANGED);
            expect(await chunkIds('raw/a.md')).toEqual(before);
            expect((await postgres.query<{ version: string; url: string }>('SELECT version, url FROM documents')).rows)
                .toEqual([{ version: 'c2', url: 'https://git.test/blob/c2/raw/a.md' }]);
        });

        it('rewrites a document whose computed fields changed even though its metadata did not', async () => {
            expect.assertions(2);

            const chunks = [TestSeed.chunkDTO(0, 'A', 'alpha')];

            await documents.upsert(TestSeed.documentDTO('raw/a.md', { metadata: { area: 'raw' }, computed: {} }), 'english', chunks);
            const change = await documents.upsert(TestSeed.documentDTO('raw/a.md', { metadata: { area: 'raw' }, computed: { area: 'raw' } }), 'english', chunks);

            expect(change).toBe(DOCUMENT_CHANGE_VALUE_UPSERT);
            expect((await postgres.query('SELECT metadata, computed FROM documents')).rows).toEqual([{ metadata: { area: 'raw' }, computed: { area: 'raw' } }]);
        });

        it('rewrites a document whose chunking changed even though its content did not', async () => {
            expect.assertions(1);

            await documents.upsert(TestSeed.documentDTO('raw/a.md'), 'english', [TestSeed.chunkDTO(0, 'A', 'alpha')]);

            expect(await documents.upsert(TestSeed.documentDTO('raw/a.md'), 'english', [TestSeed.chunkDTO(0, 'A', 'alpha'), TestSeed.chunkDTO(1, 'B', 'beta')]))
                .toBe(DOCUMENT_CHANGE_VALUE_UPSERT);
        });

        it('keeps the rows of chunks whose hash survived, adds new ones and deletes the rest', async () => {
            expect.assertions(4);

            const before = await TestSeed.seedDocument(TestSeed.documentDTO('raw/a.md'), [TestSeed.chunkDTO(0, 'A', 'alpha'), TestSeed.chunkDTO(1, 'B', 'beta'), TestSeed.chunkDTO(2, 'C', 'gamma')]);

            await documents.upsert(TestSeed.documentDTO('raw/a.md', { content: 'changed' }), 'english', [
                TestSeed.chunkDTO(0, 'C', 'gamma'),
                TestSeed.chunkDTO(1, 'D', 'delta'),
                TestSeed.chunkDTO(2, 'A', 'alpha')
            ]);
            const { rows } = await postgres.query<{ id: string; heading: string; ord: number }>(
                'SELECT c.id, c.heading, c.ord FROM chunks c ORDER BY c.ord'
            );

            expect(rows.map((row) => row.heading)).toEqual(['C', 'D', 'A']);
            expect(rows.find((row) => row.heading === 'A')?.id).toBe(before.A);
            expect(rows.find((row) => row.heading === 'C')?.id).toBe(before.C);
            expect(rows.some((row) => row.id === before.B)).toBe(false);
        });

        it('reuses each of two identical chunks once, not both on one row', async () => {
            expect.assertions(2);

            await documents.upsert(TestSeed.documentDTO('raw/a.md'), 'english', [TestSeed.chunkDTO(0, 'A', 'same', 'h'), TestSeed.chunkDTO(1, 'A', 'same', 'h')]);
            const before = await chunkIds('raw/a.md');

            await documents.upsert(TestSeed.documentDTO('raw/a.md', { content: 'changed' }), 'english', [TestSeed.chunkDTO(0, 'A', 'same', 'h'), TestSeed.chunkDTO(1, 'A', 'same', 'h')]);

            expect(await chunkIds('raw/a.md')).toEqual(before);
            expect(new Set(before).size).toBe(2);
        });
    });

    describe('delete', () => {
        it('removes the named documents and their chunks', async () => {
            expect.assertions(3);

            await TestSeed.seedDocument(TestSeed.documentDTO('raw/a.md'), [TestSeed.chunkDTO(0, 'A', 'alpha')]);
            await TestSeed.seedDocument(TestSeed.documentDTO('raw/b.md'), [TestSeed.chunkDTO(0, 'B', 'beta')]);

            expect(await documents.delete('development', ['raw/a.md', 'raw/missing.md'])).toBe(1);
            expect(await chunkIds('raw/a.md')).toEqual([]);
            expect(await chunkIds('raw/b.md')).toHaveLength(1);
        });

        it('answers 0 for nothing to delete', async () => {
            expect.assertions(1);

            expect(await documents.delete('development', [])).toBe(0);
        });

        it('keeps only the named documents on deleteAllExcept', async () => {
            expect.assertions(2);

            await TestSeed.seedDocument(TestSeed.documentDTO('raw/a.md'), [TestSeed.chunkDTO(0, 'A', 'alpha')]);
            await TestSeed.seedDocument(TestSeed.documentDTO('raw/b.md'), [TestSeed.chunkDTO(0, 'B', 'beta')]);

            expect(await documents.deleteAllExcept('development', ['raw/b.md'])).toBe(1);
            expect((await postgres.query<{ external_id: string }>('SELECT external_id FROM documents')).rows).toEqual([{ external_id: 'raw/b.md' }]);
        });
    });

    describe('find', () => {
        it('reads a document back as a DTO, date as written', async () => {
            expect.assertions(2);

            await TestSeed.seedDocument(TestSeed.documentDTO('raw/a.md', { date: '2026-01-01', url: 'https://example.test/a', metadata: { area: 'raw', repos: ['x'] } }), []);

            const [found] = await documents.find(['development'], 'raw/a.md');

            expect(found).toBeInstanceOf(DocumentDTO);
            expect(found).toEqual(expect.objectContaining({
                kb: 'development',
                externalId: 'raw/a.md',
                date: '2026-01-01',
                url: 'https://example.test/a',
                metadata: { area: 'raw', repos: ['x'] }
            }));
        });

        it('looks only in the given knowledge bases', async () => {
            expect.assertions(1);

            await TestSeed.seedDocument(TestSeed.documentDTO('raw/a.md'), []);

            expect(await documents.find(['other'], 'raw/a.md')).toEqual([]);
        });
    });

    describe('list', () => {
        const paths = (items: DocumentListItemDTO[]): string[] => items.map((item) => `${item.kb}:${item.externalId}`);

        beforeEach(async () => {
            // A second knowledge base, so the order across them is tested too.
            await postgres.query(`INSERT INTO knowledge_bases (id, source, ts_config) VALUES ('home', 'GIT', 'simple') ON CONFLICT (id) DO NOTHING`);

            for (const document of [
                TestSeed.documentDTO('work/b/spec.md', { metadata: { area: 'work', status: 'draft', repos: ['homelab'] } }),
                TestSeed.documentDTO('raw/a.md', { title: 'A', url: 'https://git.test/raw/a.md', metadata: { area: 'raw', type: 'gotcha' } }),
                TestSeed.documentDTO('work/a/spec.md', { metadata: { area: 'work', status: 'done', repos: ['homelab-apps'] } }),
                TestSeed.documentDTO('raw/b.md', { metadata: { area: 'raw', type: 'Decision' } }),
                TestSeed.documentDTO('notes/x.md', { kb: 'home', metadata: { area: 'notes' } })
            ]) {
                await TestSeed.seedDocument(document, [TestSeed.chunkDTO(0, 'A', `body of ${document.externalId}`)]);
            }
        });

        it('lists the documents of the given knowledge bases in (kb, path) order, without content', async () => {
            expect.assertions(3);

            const items = await documents.list(['development', 'home'], new Map(), null, null, 10);

            expect(paths(items)).toEqual([
                'development:raw/a.md', 'development:raw/b.md', 'development:work/a/spec.md', 'development:work/b/spec.md', 'home:notes/x.md'
            ]);
            expect(items[0]).toBeInstanceOf(DocumentListItemDTO);
            expect(items[0]).toEqual(expect.objectContaining({ kb: 'development', externalId: 'raw/a.md', title: 'A', url: 'https://git.test/raw/a.md', version: 'c1', metadata: { area: 'raw', type: 'gotcha' } }));
        });

        it('lists nothing of a knowledge base it is not given, and nothing at all for none', async () => {
            expect.assertions(2);

            expect(paths(await documents.list(['home'], new Map(), null, null, 10))).toEqual(['home:notes/x.md']);
            expect(await documents.list([], new Map(), null, null, 10)).toEqual([]);
        });

        it('pages by position: the next page starts after the given document, across knowledge bases', async () => {
            expect.assertions(3);

            const first = await documents.list(['development', 'home'], new Map(), null, null, 2);
            const second = await documents.list(['development', 'home'], new Map(), null, { kb: 'development', externalId: 'raw/b.md' }, 2);
            const last = await documents.list(['development', 'home'], new Map(), null, { kb: 'development', externalId: 'work/b/spec.md' }, 2);

            expect(paths(first)).toEqual(['development:raw/a.md', 'development:raw/b.md']);
            expect(paths(second)).toEqual(['development:work/a/spec.md', 'development:work/b/spec.md']);
            expect(paths(last)).toEqual(['home:notes/x.md']);
        });

        it('keeps paging after a document that has since been deleted', async () => {
            expect.assertions(1);

            await documents.delete('development', ['raw/b.md']);

            expect(paths(await documents.list(['development'], new Map(), null, { kb: 'development', externalId: 'raw/b.md' }, 10)))
                .toEqual(['development:work/a/spec.md', 'development:work/b/spec.md']);
        });

        it('lists only paths under a prefix, taken literally', async () => {
            expect.assertions(2);

            expect(paths(await documents.list(['development'], new Map(), 'work/', null, 10))).toEqual(['development:work/a/spec.md', 'development:work/b/spec.md']);
            // `_` and `%` are no wildcards: no path starts with them.
            expect(await documents.list(['development'], new Map(), 'raw_', null, 10)).toEqual([]);
        });

        it('filters on metadata as search does: scalars and array members, keys ANDed, values ORed, case-sensitive', async () => {
            expect.assertions(4);

            expect(paths(await documents.list(['development'], new Map([['repos', ['homelab']]]), null, null, 10))).toEqual(['development:work/b/spec.md']);
            expect(paths(await documents.list(['development'], new Map([['area', ['work']], ['status', ['draft', 'done']]]), null, null, 10)))
                .toEqual(['development:work/a/spec.md', 'development:work/b/spec.md']);
            expect(paths(await documents.list(['development'], new Map([['area', ['work']], ['status', ['done']]]), 'work/a', null, 10))).toEqual(['development:work/a/spec.md']);
            expect(await documents.list(['development'], new Map([['type', ['decision']]]), null, null, 10)).toEqual([]);
        });

        it('matches a filter in the computed fields as well as in the metadata, each kept as stored', async () => {
            expect.assertions(4);

            await TestSeed.seedDocument(TestSeed.documentDTO('mirror/homelab/README.md', {
                metadata: { area: 'x' },
                computed: { area: 'mirror', repos: ['homelab'] }
            }), [TestSeed.chunkDTO(0, 'A', 'mirrored')]);

            expect(paths(await documents.list(['development'], new Map([['repos', ['homelab']]]), null, null, 10)))
                .toEqual(['development:mirror/homelab/README.md', 'development:work/b/spec.md']);
            expect(paths(await documents.list(['development'], new Map([['area', ['mirror']]]), null, null, 10))).toEqual(['development:mirror/homelab/README.md']);
            expect(paths(await documents.list(['development'], new Map([['area', ['x']]]), null, null, 10))).toEqual(['development:mirror/homelab/README.md']);
            expect((await documents.list(['development'], new Map([['area', ['mirror']]]), null, null, 10))[0])
                .toEqual(expect.objectContaining({ metadata: { area: 'x' }, computed: { area: 'mirror', repos: ['homelab'] } }));
        });
    });
});
