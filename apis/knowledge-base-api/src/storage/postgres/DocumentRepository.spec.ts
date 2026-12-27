import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DOCUMENT_CHANGE_VALUE_UNCHANGED, DOCUMENT_CHANGE_VALUE_UPSERT } from '../../otel/telemetry.js';
import { LinkExtractorService } from '../../services/LinkExtractorService.js';
import { MarkdownChunkerService } from '../../services/MarkdownChunkerService.js';
import { TestSeed } from '../../test/TestSeed.js';
import { DocumentDependentDTO } from './dto/DocumentDependentDTO.js';
import { DocumentDTO } from './dto/DocumentDTO.js';
import { DocumentGraphLinkDTO } from './dto/DocumentGraphLinkDTO.js';
import { DocumentGraphNodeDTO } from './dto/DocumentGraphNodeDTO.js';
import type { DocumentLinkDTO } from './dto/DocumentLinkDTO.js';
import { DocumentListItemDTO } from './dto/DocumentListItemDTO.js';
import { FacetValueDTO } from './dto/FacetValueDTO.js';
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

            const change = await documents.upsert(TestSeed.documentDTO('raw/a.md', { title: 'Probes' }), 'english', [TestSeed.chunkDTO(0, 'Fact', 'The kubelet probes Traefik')], [], LinkExtractorService.VERSION, MarkdownChunkerService.VERSION);

            expect(change).toBe(DOCUMENT_CHANGE_VALUE_UPSERT);
            expect(await chunkIds('raw/a.md')).toHaveLength(1);
            // "probes" stems to "probe" in english; the title is in the vector too.
            expect((await postgres.query("SELECT 1 FROM chunks WHERE fts @@ to_tsquery('english', 'probe')")).rowCount).toBe(1);
        });

        it('only bumps the version and url when content, fields and chunks are unchanged — whatever the metadata key order', async () => {
            expect.assertions(3);

            const chunks = [TestSeed.chunkDTO(0, 'A', 'alpha')];

            // The url names the commit, as a git permalink does, so it changes with the version.
            await documents.upsert(TestSeed.documentDTO('raw/a.md', { url: 'https://git.test/blob/c1/raw/a.md', metadata: { area: 'raw', type: 'gotcha' } }), 'english', chunks, [], LinkExtractorService.VERSION, MarkdownChunkerService.VERSION);
            const before = await chunkIds('raw/a.md');
            const change = await documents.upsert(TestSeed.documentDTO('raw/a.md', {
                version: 'c2',
                url: 'https://git.test/blob/c2/raw/a.md',
                metadata: { type: 'gotcha', area: 'raw' }
            }), 'english', chunks, [], LinkExtractorService.VERSION, MarkdownChunkerService.VERSION);

            expect(change).toBe(DOCUMENT_CHANGE_VALUE_UNCHANGED);
            expect(await chunkIds('raw/a.md')).toEqual(before);
            expect((await postgres.query<{ version: string; url: string }>('SELECT version, url FROM documents')).rows)
                .toEqual([{ version: 'c2', url: 'https://git.test/blob/c2/raw/a.md' }]);
        });

        it('rewrites a document whose computed fields changed even though its metadata did not', async () => {
            expect.assertions(2);

            const chunks = [TestSeed.chunkDTO(0, 'A', 'alpha')];

            await documents.upsert(TestSeed.documentDTO('raw/a.md', { metadata: { area: 'raw' }, computed: {} }), 'english', chunks, [], LinkExtractorService.VERSION, MarkdownChunkerService.VERSION);
            const change = await documents.upsert(TestSeed.documentDTO('raw/a.md', { metadata: { area: 'raw' }, computed: { area: 'raw' } }), 'english', chunks, [], LinkExtractorService.VERSION, MarkdownChunkerService.VERSION);

            expect(change).toBe(DOCUMENT_CHANGE_VALUE_UPSERT);
            expect((await postgres.query('SELECT metadata, computed FROM documents')).rows).toEqual([{ metadata: { area: 'raw' }, computed: { area: 'raw' } }]);
        });

        it('rewrites a document whose chunking changed even though its content did not', async () => {
            expect.assertions(1);

            await documents.upsert(TestSeed.documentDTO('raw/a.md'), 'english', [TestSeed.chunkDTO(0, 'A', 'alpha')], [], LinkExtractorService.VERSION, MarkdownChunkerService.VERSION);

            expect(await documents.upsert(TestSeed.documentDTO('raw/a.md'), 'english', [TestSeed.chunkDTO(0, 'A', 'alpha'), TestSeed.chunkDTO(1, 'B', 'beta')], [], LinkExtractorService.VERSION, MarkdownChunkerService.VERSION))
                .toBe(DOCUMENT_CHANGE_VALUE_UPSERT);
        });

        it('keeps the rows of chunks whose hash survived, adds new ones and deletes the rest', async () => {
            expect.assertions(4);

            const before = await TestSeed.seedDocument(TestSeed.documentDTO('raw/a.md'), [TestSeed.chunkDTO(0, 'A', 'alpha'), TestSeed.chunkDTO(1, 'B', 'beta'), TestSeed.chunkDTO(2, 'C', 'gamma')]);

            await documents.upsert(TestSeed.documentDTO('raw/a.md', { content: 'changed' }), 'english', [
                TestSeed.chunkDTO(0, 'C', 'gamma'),
                TestSeed.chunkDTO(1, 'D', 'delta'),
                TestSeed.chunkDTO(2, 'A', 'alpha')
            ], [], LinkExtractorService.VERSION, MarkdownChunkerService.VERSION);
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

            await documents.upsert(TestSeed.documentDTO('raw/a.md'), 'english', [TestSeed.chunkDTO(0, 'A', 'same', 'h'), TestSeed.chunkDTO(1, 'A', 'same', 'h')], [], LinkExtractorService.VERSION, MarkdownChunkerService.VERSION);
            const before = await chunkIds('raw/a.md');

            await documents.upsert(TestSeed.documentDTO('raw/a.md', { content: 'changed' }), 'english', [TestSeed.chunkDTO(0, 'A', 'same', 'h'), TestSeed.chunkDTO(1, 'A', 'same', 'h')], [], LinkExtractorService.VERSION, MarkdownChunkerService.VERSION);

            expect(await chunkIds('raw/a.md')).toEqual(before);
            expect(new Set(before).size).toBe(2);
        });
    });

    describe('links', () => {
        const VERSION = LinkExtractorService.VERSION;
        const chunks = [TestSeed.chunkDTO(0, 'A', 'alpha')];
        const links = async (): Promise<{ external_id: string; target_kb: string | null; target: string; url: string | null; anchor: string | null; origin: string; state: string; dependency: boolean }[]> =>
            (await postgres.query<{ external_id: string; target_kb: string | null; target: string; url: string | null; anchor: string | null; origin: string; state: string; dependency: boolean }>(
                `SELECT d.external_id, l.target_kb, l.target, l.url, l.anchor, l.origin, l.state, l.dependency
                 FROM document_links l JOIN documents d ON d.id = l.source_document_id ORDER BY d.external_id, l.target`
            )).rows;
        const linksVersion = async (): Promise<number[]> =>
            (await postgres.query<{ links_version: number }>('SELECT links_version FROM documents ORDER BY external_id')).rows.map((row) => row.links_version);

        it('writes a new document\'s links, every field of each, and the extractor version', async () => {
            expect.assertions(2);

            await documents.upsert(TestSeed.documentDTO('content/a.md'), 'english', chunks, [
                TestSeed.linkDTO('content/b.md', { anchor: 'fact' }),
                TestSeed.linkDTO('raw/c.md', { targetKb: 'loxone', origin: 'frontmatter:needs', state: 'kb', dependency: true }),
                TestSeed.linkDTO('https://example.test/x', { url: 'https://example.test/x', state: 'external' })
            ], VERSION, MarkdownChunkerService.VERSION);

            expect(await links()).toEqual([
                { external_id: 'content/a.md', target_kb: null, target: 'content/b.md', url: null, anchor: 'fact', origin: 'body', state: 'internal', dependency: false },
                { external_id: 'content/a.md', target_kb: null, target: 'https://example.test/x', url: 'https://example.test/x', anchor: null, origin: 'body', state: 'external', dependency: false },
                { external_id: 'content/a.md', target_kb: 'loxone', target: 'raw/c.md', url: null, anchor: null, origin: 'frontmatter:needs', state: 'kb', dependency: true }
            ]);
            expect(await linksVersion()).toEqual([VERSION]);
        });

        it('replaces a changed document\'s links, and only that document\'s', async () => {
            expect.assertions(1);

            await documents.upsert(TestSeed.documentDTO('content/a.md'), 'english', chunks, [TestSeed.linkDTO('content/old.md')], VERSION, MarkdownChunkerService.VERSION);
            await documents.upsert(TestSeed.documentDTO('content/b.md'), 'english', chunks, [TestSeed.linkDTO('content/a.md')], VERSION, MarkdownChunkerService.VERSION);
            await documents.upsert(TestSeed.documentDTO('content/a.md', { content: 'changed' }), 'english', chunks, [TestSeed.linkDTO('content/new.md')], VERSION, MarkdownChunkerService.VERSION);

            expect((await links()).map((link) => [link.external_id, link.target])).toEqual([
                ['content/a.md', 'content/new.md'],
                ['content/b.md', 'content/a.md']
            ]);
        });

        it('replaces an unchanged document\'s links, still as unchanged: the settings decide them too', async () => {
            expect.assertions(2);

            await documents.upsert(TestSeed.documentDTO('content/a.md'), 'english', chunks, [TestSeed.linkDTO('content/b.md')], VERSION, MarkdownChunkerService.VERSION);

            expect(await documents.upsert(TestSeed.documentDTO('content/a.md', { version: 'c2' }), 'english', chunks, [TestSeed.linkDTO('content/other.md')], VERSION, MarkdownChunkerService.VERSION))
                .toBe(DOCUMENT_CHANGE_VALUE_UNCHANGED);
            expect((await links()).map((link) => link.target)).toEqual(['content/other.md']);
        });

        it('leaves links of a newer version alone, as an older instance finds during a rollout', async () => {
            expect.assertions(2);

            await documents.upsert(TestSeed.documentDTO('content/a.md'), 'english', chunks, [TestSeed.linkDTO('content/b.md')], VERSION + 1, MarkdownChunkerService.VERSION);
            await documents.upsert(TestSeed.documentDTO('content/a.md', { version: 'c2' }), 'english', chunks, [TestSeed.linkDTO('content/other.md')], VERSION, MarkdownChunkerService.VERSION);

            expect((await links()).map((link) => link.target)).toEqual(['content/b.md']);
            expect(await linksVersion()).toEqual([VERSION + 1]);
        });

        it('backfills an unchanged document whose links are of an older version, still as unchanged', async () => {
            expect.assertions(4);

            // As the migration leaves a row indexed before links existed: version 0, no links.
            await documents.upsert(TestSeed.documentDTO('content/a.md'), 'english', chunks, [], 0, MarkdownChunkerService.VERSION);
            const before = await chunkIds('content/a.md');

            expect(await documents.upsert(TestSeed.documentDTO('content/a.md', { version: 'c2' }), 'english', chunks, [TestSeed.linkDTO('content/b.md')], VERSION, MarkdownChunkerService.VERSION))
                .toBe(DOCUMENT_CHANGE_VALUE_UNCHANGED);
            expect((await links()).map((link) => link.target)).toEqual(['content/b.md']);
            expect(await linksVersion()).toEqual([VERSION]);
            expect(await chunkIds('content/a.md')).toEqual(before);
        });

        it('tells whether a knowledge base still holds a document whose links are of an older version', async () => {
            expect.assertions(4);

            expect(await documents.hasLinksOlderThan('development', VERSION)).toBe(false);

            await postgres.query(`INSERT INTO knowledge_bases (id, source, ts_config) VALUES ('home', 'GIT', 'simple') ON CONFLICT (id) DO NOTHING`);
            await documents.upsert(TestSeed.documentDTO('content/a.md'), 'english', chunks, [], VERSION, MarkdownChunkerService.VERSION);
            await documents.upsert(TestSeed.documentDTO('raw/b.md', { kb: 'home' }), 'english', chunks, [], 0, MarkdownChunkerService.VERSION);

            expect(await documents.hasLinksOlderThan('development', VERSION)).toBe(false);
            expect(await documents.hasLinksOlderThan('home', VERSION)).toBe(true);

            await documents.upsert(TestSeed.documentDTO('raw/b.md', { kb: 'home', version: 'c2' }), 'english', chunks, [], VERSION, MarkdownChunkerService.VERSION);

            expect(await documents.hasLinksOlderThan('home', VERSION)).toBe(false);
        });

        it('raises one document\'s links version, never lowers it, and leaves its links alone', async () => {
            expect.assertions(2);

            await documents.upsert(TestSeed.documentDTO('content/a.md'), 'english', chunks, [TestSeed.linkDTO('content/old.md')], 0, MarkdownChunkerService.VERSION);
            await documents.upsert(TestSeed.documentDTO('content/b.md'), 'english', chunks, [], VERSION, MarkdownChunkerService.VERSION);
            await documents.markLinksVersion('development', 'content/a.md', VERSION);
            await documents.markLinksVersion('development', 'content/b.md', 0);

            expect(await linksVersion()).toEqual([VERSION, VERSION]);
            expect((await links()).map((link) => link.target)).toEqual(['content/old.md']);
        });

        it('reads the title of each forward link\'s target, and metadata and computed only on request', async () => {
            expect.assertions(3);

            await postgres.query(`INSERT INTO knowledge_bases (id, source, ts_config) VALUES ('home', 'GIT', 'simple') ON CONFLICT (id) DO NOTHING`);
            await documents.upsert(TestSeed.documentDTO('content/b.md', { title: 'B', metadata: { type: 'spec' } }), 'english', chunks, [], VERSION, MarkdownChunkerService.VERSION);
            await documents.upsert(TestSeed.documentDTO('raw/c.md', { kb: 'home', title: 'C' }), 'english', chunks, [], VERSION, MarkdownChunkerService.VERSION);
            await documents.upsert(TestSeed.documentDTO('content/a.md'), 'english', chunks, [
                TestSeed.linkDTO('content/b.md'),
                TestSeed.linkDTO('raw/c.md', { targetKb: 'home-link', state: 'kb' }),
                TestSeed.linkDTO('content/gone.md'),
                TestSeed.linkDTO('https://example.test/x', { url: 'https://example.test/x', state: 'external' })
            ], VERSION, MarkdownChunkerService.VERSION);

            const linkIds = [{ kb: 'development', linkId: 'dev-link' }, { kb: 'home', linkId: 'home-link' }];
            const plain = await documents.forwardLinks('development', 'content/a.md', linkIds);
            const extras = await documents.forwardLinks('development', 'content/a.md', linkIds, { metadata: true, computed: true });

            expect(plain.map((link) => [link.title, link.targetExists])).toEqual([['B', true], ['C', true], [null, false], [null, false]]);
            expect(plain.every((link) => link.metadata === undefined && link.computed === undefined)).toBe(true);
            expect(extras[0]).toEqual(expect.objectContaining({ metadata: { type: 'spec' }, computed: { area: 'content' } }));
        });

        it('reads the title of each backlink\'s source, and metadata and computed only on request', async () => {
            expect.assertions(2);

            await documents.upsert(TestSeed.documentDTO('content/b.md', { title: 'B', metadata: { type: 'spec' } }), 'english', chunks, [TestSeed.linkDTO('content/a.md')], VERSION, MarkdownChunkerService.VERSION);

            const plain = await documents.backlinks('development', 'content/a.md', 'dev-link', ['development']);
            const extras = await documents.backlinks('development', 'content/a.md', 'dev-link', ['development'], { metadata: true, computed: false });

            expect(plain).toEqual([expect.objectContaining({ title: 'B', externalId: 'content/b.md' })]);
            expect(extras[0]).toEqual(expect.objectContaining({ metadata: { type: 'spec' } }));
        });

        it('deletes a document\'s links with it, keeping the links of others that point at it', async () => {
            expect.assertions(2);

            await documents.upsert(TestSeed.documentDTO('content/a.md'), 'english', chunks, [TestSeed.linkDTO('content/b.md')], VERSION, MarkdownChunkerService.VERSION);
            await documents.upsert(TestSeed.documentDTO('content/b.md'), 'english', chunks, [TestSeed.linkDTO('content/a.md')], VERSION, MarkdownChunkerService.VERSION);
            await documents.upsert(TestSeed.documentDTO('content/c.md'), 'english', chunks, [TestSeed.linkDTO('content/a.md')], VERSION, MarkdownChunkerService.VERSION);

            expect(await documents.delete('development', ['content/a.md'])).toBe(1);
            await documents.deleteAllExcept('development', ['content/b.md']);

            expect((await links()).map((link) => [link.external_id, link.target])).toEqual([['content/b.md', 'content/a.md']]);
        });
    });

    describe('dependents', () => {
        const LINK_IDS = [{ kb: 'development', linkId: 'dev-link' }, { kb: 'home', linkId: 'home-link' }];
        const A = 'content/a.md';
        const B = 'content/b.md';
        const C = 'content/c.md';
        const needs = (target: string, overrides: Partial<DocumentLinkDTO> = {}): DocumentLinkDTO =>
            TestSeed.linkDTO(target, { origin: 'frontmatter:needs', dependency: true, ...overrides });
        const seed = (externalId: string, links: DocumentLinkDTO[] = [], overrides: Partial<DocumentDTO> = {}): Promise<unknown> =>
            documents.upsert(TestSeed.documentDTO(externalId, overrides), 'english', [], links, LinkExtractorService.VERSION, MarkdownChunkerService.VERSION);
        const dependents = async (ids: string[], linkIds = LINK_IDS): Promise<[string, string[]][]> =>
            (await documents.dependents('development', ids, linkIds)).map((found) => [
                `${found.kb}/${found.externalId}`,
                found.dependsOn.map((target) => `${target.kb}/${target.externalId}`)
            ]);

        it('finds direct and indirect dependents, each with the documents it depends on', async () => {
            expect.assertions(1);

            await seed(A);
            await seed(B, [needs(A), needs(A, { anchor: 'why' }), needs('content/unrelated.md')]);
            await seed(C, [needs(B), needs(A)]);
            await seed('content/unrelated.md');

            expect(await dependents([A])).toEqual([
                [`development/${B}`, [`development/${A}`]],
                [`development/${C}`, [`development/${A}`, `development/${B}`]]
            ]);
        });

        it('ends on a cycle and leaves out a document\'s dependency on itself', async () => {
            expect.assertions(1);

            await seed(A, [needs(C)]);
            await seed(B, [needs(A), needs(B)]);
            await seed(C, [needs(B)]);

            expect(await dependents([A])).toEqual([
                [`development/${B}`, [`development/${A}`]],
                [`development/${C}`, [`development/${B}`]]
            ]);
        });

        it('leaves out the documents asked about, also one that depends on another', async () => {
            expect.assertions(1);

            await seed(A);
            await seed(B, [needs(A)]);
            await seed(C, [needs(B)]);

            expect(await dependents([A, B])).toEqual([[`development/${C}`, [`development/${B}`]]]);
        });

        it('follows no link that is not a dependency, and none that leaves its mirrored repository', async () => {
            expect.assertions(1);

            await seed(A);
            await seed(B, [TestSeed.linkDTO(A), TestSeed.linkDTO(A, { origin: 'frontmatter:superseded_by' })]);
            await seed('mirror/one/c.md', [needs(A, { state: 'outside-mirror' })]);

            expect(await dependents([A])).toEqual([]);
        });

        it('goes through other knowledge bases and back, a path naming a document of its own one', async () => {
            expect.assertions(2);

            await postgres.query(`INSERT INTO knowledge_bases (id, source, ts_config) VALUES ('home', 'GIT', 'simple') ON CONFLICT (id) DO NOTHING`);
            await seed(A);
            await seed(B, [needs('content/x.md', { targetKb: 'home-link', state: 'kb' })]);
            await seed('content/x.md', [needs(A, { targetKb: 'dev-link', state: 'kb' })], { kb: 'home' });
            await seed(A, [], { kb: 'home' });
            await seed('content/y.md', [needs(A)], { kb: 'home' });

            expect(await dependents([A])).toEqual([
                [`development/${B}`, ['home/content/x.md']],
                ['home/content/x.md', [`development/${A}`]]
            ]);
            // A knowledge base that is not served is not walked.
            expect(await dependents([A], [LINK_IDS[0]])).toEqual([]);
        });

        it('reads the title, and the metadata only on request', async () => {
            expect.assertions(3);

            await seed(A);
            await seed(B, [needs(A)], { title: 'B', metadata: { type: 'spec' } });

            const [plain] = await documents.dependents('development', [A], LINK_IDS);
            const [extended] = await documents.dependents('development', [A], LINK_IDS, true);

            expect(plain).toBeInstanceOf(DocumentDependentDTO);
            expect([plain.title, plain.metadata]).toEqual(['B', undefined]);
            expect(extended.metadata).toEqual({ type: 'spec' });
        });

        it('names the ids that are not indexed in the knowledge base, in the order given', async () => {
            expect.assertions(1);

            await seed(A);

            expect(await documents.missing('development', ['content/z.md', A, 'content/gone.md'])).toEqual(['content/z.md', 'content/gone.md']);
        });
    });

    describe('chunks version', () => {
        const VERSION = MarkdownChunkerService.VERSION;
        const chunks = [TestSeed.chunkDTO(0, 'A', 'alpha')];
        const chunksVersion = async (): Promise<number[]> =>
            (await postgres.query<{ chunks_version: number }>('SELECT chunks_version FROM documents ORDER BY external_id')).rows.map((row) => row.chunks_version);

        it('raises the version of an unchanged document, keeping its chunks, and records it on a rewrite', async () => {
            expect.assertions(4);

            // As the migration leaves a row chunked before the version was recorded.
            await documents.upsert(TestSeed.documentDTO('content/a.md'), 'english', chunks, [], LinkExtractorService.VERSION, 0);
            const before = await chunkIds('content/a.md');

            expect(await documents.upsert(TestSeed.documentDTO('content/a.md', { version: 'c2' }), 'english', chunks, [], LinkExtractorService.VERSION, VERSION))
                .toBe(DOCUMENT_CHANGE_VALUE_UNCHANGED);
            expect(await chunkIds('content/a.md')).toEqual(before);

            await documents.upsert(TestSeed.documentDTO('content/b.md'), 'english', chunks, [], LinkExtractorService.VERSION, 0);
            await documents.upsert(TestSeed.documentDTO('content/b.md', { content: 'changed' }), 'english', chunks, [], LinkExtractorService.VERSION, VERSION);

            expect(await chunksVersion()).toEqual([VERSION, VERSION]);
            // A run that still writes an older version never lowers a row's.
            await documents.upsert(TestSeed.documentDTO('content/a.md', { version: 'c3' }), 'english', chunks, [], LinkExtractorService.VERSION, 0);
            expect(await chunksVersion()).toEqual([VERSION, VERSION]);
        });

        it('tells whether a knowledge base still holds a document chunked by an older version', async () => {
            expect.assertions(3);

            expect(await documents.hasChunksOlderThan('development', VERSION)).toBe(false);

            await documents.upsert(TestSeed.documentDTO('content/a.md'), 'english', chunks, [], LinkExtractorService.VERSION, 0);

            expect(await documents.hasChunksOlderThan('development', VERSION)).toBe(true);

            await documents.upsert(TestSeed.documentDTO('content/a.md', { version: 'c2' }), 'english', chunks, [], LinkExtractorService.VERSION, VERSION);

            expect(await documents.hasChunksOlderThan('development', VERSION)).toBe(false);
        });

        it('raises one document\'s chunks version, never lowers it, and leaves its chunks alone', async () => {
            expect.assertions(2);

            await documents.upsert(TestSeed.documentDTO('content/a.md'), 'english', chunks, [], LinkExtractorService.VERSION, 0);
            await documents.upsert(TestSeed.documentDTO('content/b.md'), 'english', chunks, [], LinkExtractorService.VERSION, VERSION);
            const before = await chunkIds('content/a.md');

            await documents.markChunksVersion('development', 'content/a.md', VERSION);
            await documents.markChunksVersion('development', 'content/b.md', 0);

            expect(await chunksVersion()).toEqual([VERSION, VERSION]);
            expect(await chunkIds('content/a.md')).toEqual(before);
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
                'development:raw/a.md',
                'development:raw/b.md',
                'development:work/a/spec.md',
                'development:work/b/spec.md',
                'home:notes/x.md'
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

    describe('facets', () => {
        it('counts the scalar values under every key of both columns, skipping objects, arrays and null', async () => {
            expect.assertions(2);

            await TestSeed.seedDocument(TestSeed.documentDTO('raw/a.md', { metadata: { type: 'spec', draft: true, rank: 3, tags: ['x'], meta: { a: 1 }, none: null }, computed: { area: 'raw' } }), []);
            await TestSeed.seedDocument(TestSeed.documentDTO('raw/b.md', { metadata: { type: 'spec' }, computed: { area: 'raw' } }), []);
            await TestSeed.seedDocument(TestSeed.documentDTO('raw/c.md', { metadata: { type: 'gotcha' }, computed: { area: 'raw' } }), []);

            const rows = await documents.facets(['development']);

            expect(rows[0]).toBeInstanceOf(FacetValueDTO);
            expect(rows.map((row) => `${row.source}.${row.key}=${row.value}:${row.count}`)).toEqual([
                'metadata.draft=true:1',
                'metadata.rank=3:1',
                'metadata.type=spec:2',
                'metadata.type=gotcha:1',
                'computed.area=raw:3'
            ]);
        });

        it('counts only the given knowledge bases', async () => {
            expect.assertions(2);

            await postgres.query(`INSERT INTO knowledge_bases (id, source, ts_config) VALUES ('home', 'GIT', 'simple') ON CONFLICT (id) DO NOTHING`);
            await TestSeed.seedDocument(TestSeed.documentDTO('raw/a.md', { metadata: { type: 'spec' } }), []);
            await TestSeed.seedDocument(TestSeed.documentDTO('raw/a.md', { kb: 'home', metadata: { type: 'home' } }), []);

            expect((await documents.facets(['home'])).filter((row) => row.key === 'type').map((row) => row.value)).toEqual(['home']);
            expect(await documents.facets([])).toEqual([]);
        });
    });

    describe('graph', () => {
        const IDS = [{ kb: 'development', linkId: 'dev-link' }, { kb: 'home', linkId: 'home-link' }];
        const url = 'https://example.test/x';

        beforeEach(async () => {
            await postgres.query(`INSERT INTO knowledge_bases (id, source, ts_config) VALUES ('home', 'GIT', 'simple') ON CONFLICT (id) DO NOTHING`);
            await documents.upsert(TestSeed.documentDTO('content/a.md', { title: 'A', metadata: { type: 'spec' }, content: '# A\nbody' }), 'english', [], [
                TestSeed.linkDTO('content/b.md'),
                TestSeed.linkDTO('content/b.md', { anchor: 'x' }),
                TestSeed.linkDTO('content/gone.md'),
                TestSeed.linkDTO('content/c.md', { targetKb: 'home-link', state: 'kb' }),
                TestSeed.linkDTO('content/c.md', { targetKb: 'nobody', state: 'kb' }),
                TestSeed.linkDTO(url, { url, state: 'external' })
            ], LinkExtractorService.VERSION, MarkdownChunkerService.VERSION);
            await documents.upsert(TestSeed.documentDTO('content/b.md'), 'english', [], [], LinkExtractorService.VERSION, MarkdownChunkerService.VERSION);
            await documents.upsert(TestSeed.documentDTO('content/c.md', { kb: 'home' }), 'english', [], [TestSeed.linkDTO('content/b.md')], LinkExtractorService.VERSION, MarkdownChunkerService.VERSION);
        });

        it('reads the documents of the given knowledge bases in (kb, path) order, without their content', async () => {
            expect.assertions(4);

            const nodes = await documents.graphNodes(['development', 'home']);

            expect(nodes.map((node) => `${node.kb}:${node.externalId}`)).toEqual(['development:content/a.md', 'development:content/b.md', 'home:content/c.md']);
            expect(nodes[0]).toBeInstanceOf(DocumentGraphNodeDTO);
            expect(nodes[0]).toEqual(expect.objectContaining({ title: 'A', metadata: { type: 'spec' }, computed: { area: 'content' } }));
            expect(await documents.graphNodes([])).toEqual([]);
        });

        it('keeps the documents matching the filter: any of the values of a key, all of the keys, the column named', async () => {
            expect.assertions(5);

            const ids = async (filter: Parameters<typeof documents.graphNodes>[1]): Promise<string[]> =>
                (await documents.graphNodes(['development', 'home'], filter)).map((node) => node.externalId);

            expect(await ids([{ source: 'metadata', key: 'type', values: ['spec'] }])).toEqual(['content/a.md']);
            expect(await ids([{ source: 'metadata', key: 'type', values: ['spec', 'none'] }, { source: 'computed', key: 'area', values: ['content'] }])).toEqual(['content/a.md']);
            expect(await ids([{ source: 'metadata', key: 'type', values: ['spec'] }, { source: 'computed', key: 'area', values: ['other'] }])).toEqual([]);
            expect(await ids([{ source: 'computed', key: 'type', values: ['spec'] }])).toEqual([]);
            expect(await ids([{ source: 'computed', key: 'area', values: ['content'] }])).toEqual(['content/a.md', 'content/b.md', 'content/c.md']);
        });

        it('reads the links of the given knowledge bases, counted per target, each saying whether its target is indexed', async () => {
            expect.assertions(3);

            const links = await documents.graphLinks(['development'], IDS);
            const row = (target: string, state: string, targetKb: string | null, count: number, targetExists: boolean): object =>
                ({ sourceKb: 'development', sourceId: 'content/a.md', targetKb, target, state, count, targetExists });

            expect(links[0]).toBeInstanceOf(DocumentGraphLinkDTO);
            expect(links).toEqual([
                row('content/b.md', 'internal', null, 2, true),
                row('content/gone.md', 'internal', null, 1, false),
                row(url, 'external', null, 1, false),
                row('content/c.md', 'kb', 'home-link', 1, true),
                row('content/c.md', 'kb', 'nobody', 1, false)
            ]);
            expect(await documents.graphLinks([], IDS)).toEqual([]);
        });

        it('reads the links of another knowledge base on their own, a path in it naming its own documents', async () => {
            expect.assertions(1);

            expect(await documents.graphLinks(['home'], IDS)).toEqual([
                { sourceKb: 'home', sourceId: 'content/c.md', targetKb: null, target: 'content/b.md', state: 'internal', count: 1, targetExists: false }
            ]);
        });

        describe('graphNeighbourhood', () => {
            const reach = async (depth: number, kbs = ['development', 'home'], from = { kb: 'development', externalId: 'content/p.md' }): Promise<string[]> =>
                (await documents.graphNeighbourhood(kbs, from, depth, IDS)).map((node) => `${node.kb}:${node.externalId}`);

            beforeEach(async () => {
                // p -> q -> r -> p (a cycle), r -> h (home, other knowledge base), s -> p (reached backwards), x alone.
                const put = (id: string, links: ReturnType<typeof TestSeed.linkDTO>[], kb = 'development'): Promise<unknown> =>
                    documents.upsert(TestSeed.documentDTO(id, { kb }), 'english', [], links, LinkExtractorService.VERSION, MarkdownChunkerService.VERSION);

                await put('content/p.md', [TestSeed.linkDTO('content/q.md')]);
                await put('content/q.md', [TestSeed.linkDTO('content/r.md')]);
                await put('content/r.md', [TestSeed.linkDTO('content/p.md'), TestSeed.linkDTO('content/h.md', { targetKb: 'home-link', state: 'kb' })]);
                await put('content/h.md', [], 'home');
                await put('content/s.md', [TestSeed.linkDTO('content/p.md')]);
                await put('content/x.md', []);
            });

            it('reaches the document itself at depth 1 and its direct neighbours, both ways', async () => {
                expect.assertions(1);

                expect(await reach(1)).toEqual(['development:content/p.md', 'development:content/q.md', 'development:content/r.md', 'development:content/s.md']);
            });

            it('goes one link further per depth, across knowledge bases, and stops in a cycle', async () => {
                expect.assertions(2);

                expect(await reach(2)).toEqual(['development:content/p.md', 'development:content/q.md', 'development:content/r.md', 'development:content/s.md', 'home:content/h.md']);
                expect(await reach(3)).toEqual(await reach(2));
            });

            it('does not follow a link into a knowledge base outside the given ones, nor start there', async () => {
                expect.assertions(2);

                expect(await reach(3, ['development'])).not.toContain('home:content/h.md');
                expect(await reach(3, ['home'], { kb: 'development', externalId: 'content/p.md' })).toEqual([]);
            });

            it('filters the neighbours after the walk and always keeps the document it starts from', async () => {
                expect.assertions(2);

                await documents.upsert(TestSeed.documentDTO('content/q.md', { metadata: { type: 'spec' } }), 'english', [], [TestSeed.linkDTO('content/r.md')], LinkExtractorService.VERSION, MarkdownChunkerService.VERSION);

                const from = { kb: 'development', externalId: 'content/p.md' };
                const filter = [{ source: 'metadata' as const, key: 'type', values: ['spec'] }];
                const ids = async (start: typeof from): Promise<string[]> =>
                    (await documents.graphNeighbourhood(['development', 'home'], start, 2, IDS, filter)).map((node) => `${node.kb}:${node.externalId}`);

                expect(await ids(from)).toEqual(['development:content/p.md', 'development:content/q.md']);
                expect(await ids({ kb: 'development', externalId: 'content/s.md' })).toEqual(['development:content/q.md', 'development:content/s.md']);
            });

            it('is empty for a document that is not indexed, and keeps a lone document alone', async () => {
                expect.assertions(2);

                expect(await reach(2, ['development'], { kb: 'development', externalId: 'content/none.md' })).toEqual([]);
                expect(await reach(3, ['development'], { kb: 'development', externalId: 'content/x.md' })).toEqual(['development:content/x.md']);
            });
        });
    });
});
