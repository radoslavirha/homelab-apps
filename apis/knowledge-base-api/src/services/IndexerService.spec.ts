import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { BaseLogger } from '@radoslavirha/tsed-logger';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OllamaEndpoint } from '../endpoints/ollama/OllamaEndpoint.js';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import { KnowledgeBaseLayout } from '../models/config/KnowledgeBaseLayout.enum.js';
import { InvalidSettingsError } from '../sources/InvalidSettingsError.js';
import { SourceAdapterFactory } from '../sources/SourceAdapterFactory.js';
import { DocumentRepository } from '../storage/postgres/DocumentRepository.js';
import { EmbeddingRepository } from '../storage/postgres/EmbeddingRepository.js';
import { KnowledgeBaseRepository } from '../storage/postgres/KnowledgeBaseRepository.js';
import { PostgresService } from '../storage/postgres/PostgresService.js';
import { FakeOllamaEndpoint } from '../test/FakeOllamaEndpoint.js';
import { FakeSourceAdapterFactory } from '../test/FakeSourceAdapterFactory.js';
import { TestFakes } from '../test/TestFakes.js';
import { KnowledgeBaseTelemetry } from '../otel/KnowledgeBaseTelemetry.js';
import { ConfigService } from './ConfigService.js';
import { IndexerService } from './IndexerService.js';
import { KnowledgeBaseSettingsService } from './KnowledgeBaseSettingsService.js';
import { LinkExtractorService } from './LinkExtractorService.js';
import { MarkdownChunkerService } from './MarkdownChunkerService.js';
import { ParserProcessService } from './ParserProcessService.js';

const NOTE = `---
date: 2026-01-01
type: gotcha
---
# ConfigMap envFrom changes don't restart pods

## Fact

A pod keeps the environment it booted with.

## How to apply

Check the pod age before blaming the sync.
`;

/** Started by hand: no limit on the embedding backlog. */
const MANUAL = { full: false, manual: true };

/**
 * The pipeline against a real database, with the source and the embedder replaced: what reaches
 * the database and the embedder for each kind of change a source can report.
 */
describe('IndexerService', () => {
    let indexer: IndexerService;
    let postgres: PostgresService;
    let ollama: FakeOllamaEndpoint;
    let sources: FakeSourceAdapterFactory;
    let dev: KnowledgeBaseConfig;

    const count = async (sql: string): Promise<number> => Number((await postgres.query<{ n: string }>(sql)).rows[0].n);
    const chunkIds = async (externalId: string): Promise<Record<string, string>> => {
        const { rows } = await postgres.query<{ heading: string; id: string }>(
            'SELECT c.heading, c.id FROM chunks c JOIN documents d ON d.id = c.document_id WHERE d.external_id = $1',
            [externalId]
        );

        return Object.fromEntries(rows.map((row) => [row.heading, row.id]));
    };

    beforeEach(async () => {
        ollama = new FakeOllamaEndpoint();
        sources = new FakeSourceAdapterFactory();

        await PlatformTest.create({
            imports: [
                { token: OllamaEndpoint, use: ollama },
                { token: SourceAdapterFactory, use: sources }
            ]
        });

        indexer = PlatformTest.get<IndexerService>(IndexerService);
        postgres = PlatformTest.get<PostgresService>(PostgresService);
        [dev] = PlatformTest.get<ConfigService>(ConfigService).config.knowledgeBases;
        await postgres.query('TRUNCATE documents CASCADE');
        await postgres.query("UPDATE knowledge_bases SET cursor = NULL WHERE id = 'development'");
    });
    afterEach(PlatformTest.reset);
    afterEach(() => vi.restoreAllMocks());

    it('indexes a first snapshot: documents, chunks, vectors and the cursor', async () => {
        expect.assertions(5);

        sources.adapter.next = { upserts: [TestFakes.sourceDocument('raw/note.md', NOTE, { title: 'Pods keep their env' })], deletes: [], cursor: 'c1', complete: true };

        const result = await indexer.index(dev, MANUAL);

        expect(result).toMatchObject({ cursor: 'c1', complete: true, upserted: 1, unchanged: 0, deleted: 0, embedded: { 'test-embed:v1': 2 } });
        expect(await count('SELECT count(*) AS n FROM chunks')).toBe(2);
        expect(await count("SELECT count(*) AS n FROM embeddings WHERE model = 'test-embed:v1'")).toBe(2);
        expect(await count("SELECT count(*) AS n FROM knowledge_bases WHERE id = 'development' AND cursor = 'c1'")).toBe(1);
        // The model's template, with the title and the heading path, is what reached Ollama.
        expect(ollama.embeddedDocuments).toEqual([
            'title: Pods keep their env | text: Fact\n\nA pod keeps the environment it booted with.',
            'title: Pods keep their env | text: How to apply\n\nCheck the pod age before blaming the sync.'
        ]);
    });

    it('passes the stored cursor to the source, or none on a full run', async () => {
        expect.assertions(1);

        sources.adapter.next = { upserts: [], deletes: [], cursor: 'c1', complete: true };
        await indexer.index(dev, MANUAL);
        await indexer.index(dev, MANUAL);
        await indexer.index(dev, { ...MANUAL, full: true });

        expect(sources.adapter.cursors).toEqual([null, 'c1', null]);
    });

    describe('the settings of the listed commit', () => {
        const cursorOf = (): Promise<string | null> => PlatformTest.get<KnowledgeBaseRepository>(KnowledgeBaseRepository).getCursor('development');
        const at = (cursor: string): void => {
            sources.adapter.next = { upserts: [], deletes: [], cursor, complete: false };
        };

        it('lists by them, the repository\'s content.dir winning over the API config', async () => {
            expect.assertions(2);

            sources.adapter.seed('c1', '.ok/config.yml', 'content:\n  dir: docs\n');
            at('c1');

            await expect(indexer.index(dev, MANUAL)).resolves.toMatchObject({ cursor: 'c1' });
            expect(sources.adapter.listings.map(({ revision, settings }) => [revision, settings.contentRoot])).toEqual([['c1', 'docs/']]);
        });

        it('indexes nothing under the skills folder', async () => {
            expect.assertions(2);

            sources.adapter.seed('c1', 'kb.yaml', 'id: development\nskillsPath: content/.agents/skills/\n');
            sources.adapter.next = {
                upserts: [TestFakes.sourceDocument('content/a.md', NOTE), TestFakes.sourceDocument('content/.agents/skills/x/SKILL.md', NOTE)],
                deletes: [],
                cursor: 'c1',
                complete: true
            };

            await expect(indexer.index(dev, MANUAL)).resolves.toMatchObject({ upserted: 1 });
            expect((await postgres.query<{ external_id: string }>('SELECT external_id FROM documents')).rows).toEqual([{ external_id: 'content/a.md' }]);
        });

        it('lists everything when they differ from those at the cursor, and compares again after', async () => {
            expect.assertions(1);

            sources.adapter.seed('c2', 'kb.yaml', 'id: development\nexclude: [content/drafts/]\n');
            sources.adapter.seed('c3', 'kb.yaml', 'id: development\nexclude: [content/drafts/]\n');
            sources.adapter.seed('c4', 'kb.yaml', 'id: development\nexclude: [content/drafts/]\n');

            for (const cursor of ['c1', 'c2', 'c3', 'c4']) {
                at(cursor);
                await indexer.index(dev, MANUAL);
            }

            expect(sources.adapter.cursors).toEqual([null, null, 'c2', 'c3']);
        });

        it('fails the run when they are invalid, before anything is listed, and keeps the cursor', async () => {
            expect.assertions(3);

            at('c1');
            await indexer.index(dev, MANUAL);
            sources.adapter.seed('c2', 'kb.yaml', 'id: development\ncontentType: nope\n');
            at('c2');

            await expect(indexer.index(dev, MANUAL)).rejects.toBeInstanceOf(InvalidSettingsError);
            expect(sources.adapter.cursors).toEqual([null]);
            expect(await cursorOf()).toBe('c1');
        });

        it('lists everything when those at the cursor cannot be used', async () => {
            expect.assertions(1);

            at('c1');
            await indexer.index(dev, MANUAL);
            sources.adapter.seed('c1', 'kb.yaml', 'id: development\ncontentType: nope\n');
            // As after a restart: the settings at the cursor are read again.
            (PlatformTest.get<KnowledgeBaseSettingsService>(KnowledgeBaseSettingsService) as unknown as { cache: Map<string, unknown> }).cache.clear();
            at('c2');
            await indexer.index(dev, MANUAL);

            expect(sources.adapter.cursors).toEqual([null, null]);
        });
    });

    it('reads the rules at the commit it indexes, and not again while that commit stays', async () => {
        expect.assertions(2);

        sources.adapter.seed('c1', '.ok/config.yml', 'contentRules: {}\n');
        sources.adapter.seed('c2', '.ok/config.yml', 'contentRules: {}\n');
        sources.adapter.next = { upserts: [], deletes: [], cursor: 'c1', complete: true };
        await indexer.index(dev, MANUAL);
        await indexer.index(dev, MANUAL);
        sources.adapter.next = { upserts: [], deletes: [], cursor: 'c2', complete: false };
        await indexer.index(dev, MANUAL);

        // At each commit: the settings (kb.yaml, content.dir), then the rules.
        expect(sources.adapter.fileReads).toEqual(['c1', 'c2'].flatMap((revision) => [
            { path: 'kb.yaml', revision },
            { path: '.ok/config.yml', revision },
            { path: '.ok/config.yml', revision }
        ]));
        expect(await count("SELECT count(*) AS n FROM knowledge_bases WHERE id = 'development' AND cursor = 'c2'")).toBe(1);
    });

    it('indexes as usual when the rules are broken', async () => {
        expect.assertions(2);

        sources.adapter.seed('c1', '.ok/config.yml', 'contentRules: [unclosed\n');
        sources.adapter.next = { upserts: [TestFakes.sourceDocument('raw/note.md', NOTE)], deletes: [], cursor: 'c1', complete: true };

        expect(await indexer.index(dev, MANUAL)).toMatchObject({ cursor: 'c1', upserted: 1 });
        expect(sources.adapter.fileReads).toEqual([
            { path: 'kb.yaml', revision: 'c1' },
            { path: '.ok/config.yml', revision: 'c1' },
            { path: '.ok/config.yml', revision: 'c1' }
        ]);
    });

    it('indexes a document that breaks the KB\'s schemas, and logs and counts each finding', async () => {
        expect.assertions(4);

        sources.adapter.seed('c1', '.ok/config.yml', [
            'contentRules:',
            '  frontmatter:',
            '    enabled: true',
            '    schemas:',
            '      - file: .ok/schemas/note.schema.json',
            '        appliesTo: "notes/**"'
        ].join('\n'));
        sources.adapter.seed('c1', '.ok/schemas/note.schema.json', '{ "type": "object", "required": ["status"], "properties": { "type": { "enum": ["note"] } } }');
        sources.adapter.next = {
            upserts: [
                TestFakes.sourceDocument('content/notes/bad.md', NOTE, { metadata: { type: 'gotcha' } }),
                TestFakes.sourceDocument('content/notes/good.md', NOTE, { metadata: { type: 'note', status: 'draft' } }),
                TestFakes.sourceDocument('content/specs/other.md', NOTE),
                TestFakes.sourceDocument('mirror/notes/copy.md', NOTE)
            ],
            deletes: [],
            cursor: 'c1',
            complete: true
        };

        const warn = vi.spyOn((indexer as unknown as { log: BaseLogger }).log, 'warn');
        const add = vi.spyOn(KnowledgeBaseTelemetry.instruments().rulesFindings, 'add');

        expect(await indexer.index(dev, MANUAL)).toMatchObject({ cursor: 'c1', upserted: 4 });
        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({
            event: 'INDEXER_RULES_FINDINGS',
            knowledgeBase: 'development',
            externalId: 'content/notes/bad.md',
            revision: 'c1',
            findings: [
                '.ok/schemas/note.schema.json status: must have required property \'status\'',
                expect.stringMatching(/^\.ok\/schemas\/note\.schema\.json type: /)
            ]
        }));
        expect(add).toHaveBeenCalledWith(2, { 'knowledge_base.id': 'development' });
    });

    it('re-embeds only the section that changed, and keeps the rows of the others', async () => {
        expect.assertions(5);

        sources.adapter.next = { upserts: [TestFakes.sourceDocument('raw/note.md', NOTE)], deletes: [], cursor: 'c1', complete: true };
        await indexer.index(dev, MANUAL);
        const before = await chunkIds('raw/note.md');

        ollama.requests.length = 0;
        sources.adapter.next = {
            upserts: [TestFakes.sourceDocument('raw/note.md', NOTE.replace('booted with.', 'booted with, until it restarts.'), { version: 'c2' })],
            deletes: [],
            cursor: 'c2',
            complete: false
        };
        await indexer.index(dev, MANUAL);
        const after = await chunkIds('raw/note.md');

        expect(after['How to apply']).toBe(before['How to apply']);
        expect(after.Fact).not.toBe(before.Fact);
        expect(ollama.embeddedDocuments).toHaveLength(1);
        expect(ollama.embeddedDocuments[0]).toContain('until it restarts');
        expect(await count('SELECT count(*) AS n FROM embeddings')).toBe(2);
    });

    it('only bumps the version of a document whose content did not change', async () => {
        expect.assertions(3);

        sources.adapter.next = { upserts: [TestFakes.sourceDocument('raw/note.md', NOTE)], deletes: [], cursor: 'c1', complete: true };
        await indexer.index(dev, MANUAL);
        ollama.requests.length = 0;

        sources.adapter.next = { upserts: [TestFakes.sourceDocument('raw/note.md', NOTE, { version: 'c9' })], deletes: [], cursor: 'c9', complete: true };
        const result = await indexer.index(dev, MANUAL);

        expect(result).toMatchObject({ upserted: 0, unchanged: 1 });
        expect(ollama.requests).toHaveLength(0);
        expect((await postgres.query<{ version: string }>('SELECT version FROM documents')).rows).toEqual([{ version: 'c9' }]);
    });

    it('deletes what the source reports gone, chunks and vectors with it', async () => {
        expect.assertions(4);

        sources.adapter.next = {
            upserts: [TestFakes.sourceDocument('raw/a.md', '## A\n\nalpha'), TestFakes.sourceDocument('raw/b.md', '## B\n\nbeta')],
            deletes: [],
            cursor: 'c1',
            complete: true
        };
        await indexer.index(dev, MANUAL);

        sources.adapter.next = { upserts: [], deletes: ['raw/a.md'], cursor: 'c2', complete: false };
        const result = await indexer.index(dev, MANUAL);

        expect(result.deleted).toBe(1);
        expect((await postgres.query<{ external_id: string }>('SELECT external_id FROM documents')).rows).toEqual([{ external_id: 'raw/b.md' }]);
        expect(await count('SELECT count(*) AS n FROM chunks')).toBe(1);
        expect(await count('SELECT count(*) AS n FROM embeddings')).toBe(1);
    });

    it('keeps a path reported both changed and deleted, as a rewrite paired into a rename is', async () => {
        expect.assertions(2);

        sources.adapter.next = { upserts: [TestFakes.sourceDocument('raw/a.md', '## A\n\nalpha')], deletes: [], cursor: 'c1', complete: true };
        await indexer.index(dev, MANUAL);

        sources.adapter.next = { upserts: [TestFakes.sourceDocument('raw/a.md', '## A\n\nrewritten', { version: 'c2' })], deletes: ['raw/a.md'], cursor: 'c2', complete: false };
        const result = await indexer.index(dev, MANUAL);

        expect(result.deleted).toBe(0);
        expect((await postgres.query<{ external_id: string }>('SELECT external_id FROM documents')).rows).toEqual([{ external_id: 'raw/a.md' }]);
    });

    it('treats a complete snapshot as the whole truth: anything else is deleted', async () => {
        expect.assertions(1);

        sources.adapter.next = {
            upserts: [TestFakes.sourceDocument('raw/a.md', '## A\n\nalpha'), TestFakes.sourceDocument('raw/b.md', '## B\n\nbeta')],
            deletes: [],
            cursor: 'c1',
            complete: true
        };
        await indexer.index(dev, MANUAL);

        sources.adapter.next = { upserts: [TestFakes.sourceDocument('raw/b.md', '## B\n\nbeta')], deletes: [], cursor: 'c5', complete: true };
        await indexer.index(dev, MANUAL);

        expect((await postgres.query<{ external_id: string }>('SELECT external_id FROM documents')).rows).toEqual([{ external_id: 'raw/b.md' }]);
    });

    it('reuses the vectors of a renamed file instead of embedding it again', async () => {
        expect.assertions(2);

        const body = '## Same\n\nidentical text';

        sources.adapter.next = { upserts: [TestFakes.sourceDocument('raw/old.md', body, { title: 'T' })], deletes: [], cursor: 'c1', complete: true };
        await indexer.index(dev, MANUAL);
        ollama.requests.length = 0;

        sources.adapter.next = { upserts: [TestFakes.sourceDocument('raw/new.md', body, { title: 'T' })], deletes: ['raw/old.md'], cursor: 'c2', complete: false };
        await indexer.index(dev, MANUAL);

        expect(ollama.requests).toHaveLength(0);
        expect(await count("SELECT count(*) AS n FROM embeddings e JOIN chunks c ON c.id = e.chunk_id JOIN documents d ON d.id = c.document_id WHERE d.external_id = 'raw/new.md'")).toBe(1);
    });

    it('leaves the vectors pending, without failing, when the embedder is down', async () => {
        expect.assertions(4);

        ollama.failing = true;
        sources.adapter.next = { upserts: [TestFakes.sourceDocument('raw/note.md', NOTE)], deletes: [], cursor: 'c1', complete: true };

        const result = await indexer.index(dev, MANUAL);

        expect(result.embeddingFailed).toEqual(['test-embed:v1']);
        expect(await count('SELECT count(*) AS n FROM chunks')).toBe(2);
        expect(await count('SELECT count(*) AS n FROM embeddings')).toBe(0);

        ollama.failing = false;
        sources.adapter.next = { upserts: [], deletes: [], cursor: 'c1', complete: false };
        await indexer.index(dev, MANUAL);

        expect(await count('SELECT count(*) AS n FROM embeddings')).toBe(2);
    });

    it('indexes the rest of a snapshot when one document links to a very long URL (a diagram kept in its link)', async () => {
        expect.assertions(3);

        // Diagram and dashboard editors put the whole compressed state in the URL: here 4 kB of base64url.
        const state = Buffer.concat(Array.from({ length: 96 }, (_, index) => createHash('sha256').update(String(index)).digest())).toString('base64url');
        const url = `https://diagrams.example.com/edit#pako:${state}`;

        sources.adapter.next = {
            upserts: [TestFakes.sourceDocument('content/diagram.md', `## Diagram\n\n[Edit it](${url})\n`), TestFakes.sourceDocument('content/note.md', NOTE)],
            deletes: [],
            cursor: 'c1',
            complete: true
        };

        await expect(indexer.index(dev, MANUAL)).resolves.toMatchObject({ cursor: 'c1' });
        expect(await count("SELECT count(*) AS n FROM documents WHERE external_id = 'content/note.md'")).toBe(1);
        expect(await count(`SELECT count(*) AS n FROM document_links WHERE state = 'external' AND length(target) >= ${url.length}`)).toBe(1);
    });

    it('indexes the rest of a snapshot when one file holds a NUL byte (a UTF-16 markdown file)', async () => {
        expect.assertions(3);

        // A file saved as UTF-16, decoded as UTF-8 the way GitSourceAdapter decodes every blob.
        const utf16 = Buffer.from('# Saved as UTF-16\n\n## Fact\n\nWindows editors do this.\n', 'utf16le').toString('utf-8');

        sources.adapter.next = {
            upserts: [TestFakes.sourceDocument('raw/utf16.md', utf16), TestFakes.sourceDocument('raw/note.md', NOTE)],
            deletes: [],
            cursor: 'c1',
            complete: true
        };

        await expect(indexer.index(dev, MANUAL)).resolves.toMatchObject({ cursor: 'c1', upserted: 1 });
        expect(await count("SELECT count(*) AS n FROM documents WHERE external_id = 'raw/note.md'")).toBe(1);
        expect(await count("SELECT count(*) AS n FROM documents WHERE external_id = 'raw/utf16.md'")).toBe(0);
    });

    it('skips a document whose frontmatter metadata holds a NUL byte, which jsonb refuses too', async () => {
        expect.assertions(2);

        sources.adapter.next = {
            upserts: [TestFakes.sourceDocument('raw/meta.md', NOTE, { metadata: { area: 'raw', tag: 'a\0b' } }), TestFakes.sourceDocument('raw/note.md', NOTE)],
            deletes: [],
            cursor: 'c1',
            complete: true
        };

        await expect(indexer.index(dev, MANUAL)).resolves.toMatchObject({ cursor: 'c1', upserted: 1 });
        expect((await postgres.query<{ external_id: string }>('SELECT external_id FROM documents')).rows).toEqual([{ external_id: 'raw/note.md' }]);
    });

    describe('a document that takes too long to parse', () => {
        const LONG = TestFakes.sourceDocument('raw/long.md', TestFakes.longDocument(8000));

        beforeEach(async () => {
            const configService = PlatformTest.get<ConfigService>(ConfigService);
            const { config } = configService;

            vi.spyOn(configService, 'config', 'get').mockReturnValue({ ...config, parser: { timeoutMs: 1_000, maxHeapMb: 512 } });
        });

        it('is logged and skipped, and the next one is indexed', async () => {
            expect.assertions(3);

            const { log } = indexer as unknown as { log: BaseLogger };
            const error = vi.spyOn(log, 'error').mockReturnValue(undefined);

            sources.adapter.next = { upserts: [LONG, TestFakes.sourceDocument('raw/note.md', NOTE)], deletes: [], cursor: 'c1', complete: true };

            await expect(indexer.index(dev, MANUAL)).resolves.toMatchObject({ cursor: 'c1', upserted: 1 });
            expect((await postgres.query<{ external_id: string }>('SELECT external_id FROM documents')).rows).toEqual([{ external_id: 'raw/note.md' }]);
            expect(error).toHaveBeenCalledExactlyOnceWith('Document takes longer than 1 s to process; skipped.', {
                event: 'INDEXER_DOCUMENT_SKIPPED',
                knowledgeBase: 'development',
                externalId: 'raw/long.md'
            });
        });

        it('keeps the row it had, at the current links and chunks versions', async () => {
            expect.assertions(2);

            sources.adapter.next = { upserts: [TestFakes.sourceDocument('raw/long.md', NOTE)], deletes: [], cursor: 'c1', complete: true };
            await indexer.index(dev, MANUAL);
            await postgres.query('UPDATE documents SET links_version = 0, chunks_version = 0');
            sources.adapter.next = { upserts: [LONG], deletes: [], cursor: 'c2', complete: true };
            await indexer.index(dev, MANUAL);

            expect((await postgres.query<{ content: string }>('SELECT content FROM documents')).rows).toEqual([{ content: NOTE }]);
            expect(await count(`SELECT count(*) AS n FROM documents WHERE links_version = ${LinkExtractorService.VERSION} AND chunks_version = ${MarkdownChunkerService.VERSION}`)).toBe(1);
        });
    });

    describe('an OKF bundle as the content root', () => {
        /** The OKF repo's `acme_retail` example under `content/`, plus the cases it lacks. */
        const bundle = (): Record<string, string> => {
            const root = fileURLToPath(new URL('../test/bundles/acme_retail/', import.meta.url));
            const copied = readdirSync(root, { recursive: true, encoding: 'utf-8' })
                .filter((path) => path.endsWith('.md'))
                .map((path) => [`content/${path.split(sep).join('/')}`, readFileSync(join(root, path), 'utf-8')]);

            return {
                ...Object.fromEntries(copied),
                'content/README.md': '# How this bundle is kept\n',
                'content/notes/tagged.md': '---\ntype: Note\ntags: finance\n---\n# Tagged\n',
                'content/.drafts/x.md': '---\ntype: Metric\n---\n# Draft\n',
                'content/metrics/.wip.md': '---\ntype: Metric\n---\n# Work in progress\n',
                'mirror/homelab/index.md': '# Homelab docs\n'
            };
        };

        it('never stores a reserved file the source reports: index.md, log.md or anything under a dot name in the content root', async () => {
            expect.assertions(2);

            sources.adapter.next = {
                upserts: Object.entries(bundle()).map(([path, content]) => TestFakes.sourceDocument(path, content)),
                deletes: [],
                cursor: 'c1',
                complete: true
            };

            expect(await indexer.index({ ...dev, layout: KnowledgeBaseLayout.OkfV03 }, MANUAL)).toMatchObject({ upserted: 12 });
            expect((await postgres.query<{ external_id: string }>('SELECT external_id FROM documents')).rows.map((row) => row.external_id).sort()).toEqual([
                'content/README.md',
                'content/computations/gross-margin-period.md',
                'content/computations/revenue-ytd.md',
                'content/metrics/gross-margin-legacy.md',
                'content/metrics/gross-margin.md',
                'content/metrics/revenue.md',
                'content/notes/tagged.md',
                'content/policies/margin-standard.md',
                'content/policies/revenue-recognition.md',
                'content/skills/run-on-bq.md',
                'content/tables/orders.md',
                'mirror/homelab/index.md'
            ]);
        });
    });

    it('fails the run and keeps the cursor when storing a document fails for any other reason', async () => {
        expect.assertions(2);

        const outage = new Error('Connection terminated unexpectedly');

        vi.spyOn(PlatformTest.get<DocumentRepository>(DocumentRepository), 'upsert').mockRejectedValueOnce(outage);
        sources.adapter.next = { upserts: [TestFakes.sourceDocument('raw/note.md', NOTE)], deletes: [], cursor: 'c1', complete: true };

        await expect(indexer.index(dev, MANUAL)).rejects.toBe(outage);
        expect(await PlatformTest.get<KnowledgeBaseRepository>(KnowledgeBaseRepository).getCursor('development')).toBeNull();
    });

    describe('a stopped run', () => {
        const SHUTDOWN = new DOMException('The pod is shutting down.', 'AbortError');

        it('writes nothing when stopped before its first document', async () => {
            expect.assertions(3);

            const stop = new AbortController();

            stop.abort(SHUTDOWN);
            sources.adapter.next = { upserts: [TestFakes.sourceDocument('raw/note.md', NOTE)], deletes: [], cursor: 'c1', complete: true };

            await expect(indexer.index(dev, { ...MANUAL, signal: stop.signal })).rejects.toBe(SHUTDOWN);
            expect(await count('SELECT count(*) AS n FROM documents')).toBe(0);
            expect(await PlatformTest.get<KnowledgeBaseRepository>(KnowledgeBaseRepository).getCursor('development')).toBeNull();
        });

        it('cancels the settings read, and reads them again on the next run since nothing was kept', async () => {
            expect.assertions(2);

            const stop = new AbortController();

            stop.abort(SHUTDOWN);
            sources.adapter.seed('c1', '.ok/config.yml', 'contentRules: {}\n');
            sources.adapter.next = { upserts: [], deletes: [], cursor: 'c1', complete: true };

            await expect(indexer.index(dev, { ...MANUAL, signal: stop.signal })).rejects.toBe(SHUTDOWN);
            await indexer.index(dev, MANUAL);

            expect(sources.adapter.fileReads).toEqual([
                { path: 'kb.yaml', revision: 'c1' },
                { path: 'kb.yaml', revision: 'c1' },
                { path: '.ok/config.yml', revision: 'c1' },
                { path: '.ok/config.yml', revision: 'c1' }
            ]);
        });

        it('stops while a document is parsed, skipping nothing', async () => {
            expect.assertions(4);

            const stop = new AbortController();
            const configService = PlatformTest.get<ConfigService>(ConfigService);
            const { config } = configService;
            const { log } = indexer as unknown as { log: BaseLogger };
            const error = vi.spyOn(log, 'error');

            vi.spyOn(configService, 'config', 'get').mockReturnValue({ ...config, parser: { timeoutMs: 30_000, maxHeapMb: 512 } });
            await PlatformTest.get<ParserProcessService>(ParserProcessService).scan('text');
            sources.adapter.next = { upserts: [TestFakes.sourceDocument('raw/long.md', TestFakes.longDocument(20_000))], deletes: [], cursor: 'c1', complete: true };
            setTimeout(() => stop.abort(SHUTDOWN), 500);

            await expect(indexer.index(dev, { ...MANUAL, signal: stop.signal })).rejects.toBe(SHUTDOWN);
            expect(error).not.toHaveBeenCalled();
            expect(await count('SELECT count(*) AS n FROM documents')).toBe(0);
            expect(await PlatformTest.get<KnowledgeBaseRepository>(KnowledgeBaseRepository).getCursor('development')).toBeNull();
        });

        it('stops embedding mid-way as an interruption, not an embedder failure, keeping what it stored', async () => {
            expect.assertions(4);

            const stop = new AbortController();

            // The shutdown lands while a batch is with the embedder; the call is cancelled.
            vi.spyOn(ollama, 'embed').mockImplementationOnce(() => {
                stop.abort(SHUTDOWN);

                return Promise.reject(SHUTDOWN);
            });
            sources.adapter.next = { upserts: [TestFakes.sourceDocument('raw/note.md', NOTE)], deletes: [], cursor: 'c1', complete: true };

            await expect(indexer.index(dev, { ...MANUAL, signal: stop.signal })).rejects.toBe(SHUTDOWN);
            expect(await count('SELECT count(*) AS n FROM chunks')).toBe(2);
            expect(await count('SELECT count(*) AS n FROM embeddings')).toBe(0);
            // The cursor was stored before embedding began: the next run only embeds what is pending.
            expect(await PlatformTest.get<KnowledgeBaseRepository>(KnowledgeBaseRepository).getCursor('development')).toBe('c1');
        });
    });

    it('defers a backlog above the limit on a scheduled run, and embeds it on a run by hand', async () => {
        expect.assertions(4);

        // A backlog over indexer.maxScheduledEmbeddings (300), as after adding a model.
        vi.spyOn(PlatformTest.get<EmbeddingRepository>(EmbeddingRepository), 'countPending').mockResolvedValue(301);
        sources.adapter.next = { upserts: [TestFakes.sourceDocument('raw/note.md', NOTE)], deletes: [], cursor: 'c1', complete: true };

        const scheduled = await indexer.index(dev, { full: false, manual: false });

        expect(scheduled.embeddingDeferred).toEqual(['test-embed:v1']);
        expect(await count('SELECT count(*) AS n FROM embeddings')).toBe(0);

        const manual = await indexer.index(dev, MANUAL);

        expect(manual.embeddingDeferred).toEqual([]);
        expect(await count('SELECT count(*) AS n FROM embeddings')).toBe(2);
    });

    describe('links', () => {
        const links = async (): Promise<string[][]> => (await postgres.query<{ external_id: string; target: string; state: string }>(
            `SELECT d.external_id, l.target, l.state FROM document_links l JOIN documents d ON d.id = l.source_document_id
             ORDER BY d.external_id, l.target`
        )).rows.map((row) => [row.external_id, row.target, row.state]);

        it('stores each document\'s links, from its body and its superseded_by', async () => {
            expect.assertions(1);

            sources.adapter.next = {
                upserts: [TestFakes.sourceDocument('content/a.md', '---\nsuperseded_by: /c.md\n---\n## A\n\nSee [b](b.md) and [x](https://example.test/x).\n')],
                deletes: [],
                cursor: 'c1',
                complete: true
            };
            await indexer.index(dev, MANUAL);

            expect(await links()).toEqual([
                ['content/a.md', 'content/b.md', 'internal'],
                ['content/a.md', 'content/c.md', 'internal'],
                ['content/a.md', 'https://example.test/x', 'external']
            ]);
        });

        it('replaces a changed document\'s links', async () => {
            expect.assertions(1);

            sources.adapter.next = { upserts: [TestFakes.sourceDocument('content/a.md', '## A\n\n[b](b.md)\n')], deletes: [], cursor: 'c1', complete: true };
            await indexer.index(dev, MANUAL);
            sources.adapter.next = { upserts: [TestFakes.sourceDocument('content/a.md', '## A\n\n[c](c.md)\n', { version: 'c2' })], deletes: [], cursor: 'c2', complete: false };
            await indexer.index(dev, MANUAL);

            expect(await links()).toEqual([['content/a.md', 'content/c.md', 'internal']]);
        });

        it('records no links for a document under links.exclude, and follows the setting when it changes', async () => {
            expect.assertions(4);

            const upserts = [
                TestFakes.sourceDocument('content/a.md', '## A\n\n[b](b.md)\n'),
                TestFakes.sourceDocument('content/x/CHANGELOG.md', '## 1.0.0\n\n[#1](https://example.test/pull/1)\n')
            ];
            const all = [
                ['content/a.md', 'content/b.md', 'internal'],
                ['content/x/CHANGELOG.md', 'https://example.test/pull/1', 'external']
            ];

            sources.adapter.seed('c2', 'kb.yaml', 'id: development\nlinks:\n  exclude: ["**/CHANGELOG.md"]\n');

            sources.adapter.next = { upserts, deletes: [], cursor: 'c1', complete: true };
            await indexer.index(dev, MANUAL);

            expect(await links()).toEqual(all);

            sources.adapter.next = { upserts, deletes: [], cursor: 'c2', complete: true };
            await indexer.index(dev, MANUAL);

            expect(await links()).toEqual([all[0]]);
            expect(await count('SELECT count(*) AS n FROM documents')).toBe(2);

            sources.adapter.next = { upserts, deletes: [], cursor: 'c3', complete: true };
            await indexer.index(dev, MANUAL);

            expect(await links()).toEqual(all);
        });

        it('marks what the impact keys of the repository name as a dependency, and follows the setting when it changes', async () => {
            expect.assertions(3);

            const dependencies = async (): Promise<string[]> => (await postgres.query<{ target: string }>(
                'SELECT target FROM document_links WHERE dependency ORDER BY target'
            )).rows.map((row) => row.target);
            const upserts = [TestFakes.sourceDocument('content/a.md', '---\nneeds: ["[[b]]", c.md]\nuses: d.md\n---\n## A\n\n[e](e.md)\n')];

            sources.adapter.seed('c2', 'kb.yaml', 'id: development\nimpact:\n  keys: [needs]\n');
            sources.adapter.seed('c3', 'kb.yaml', 'id: development\nimpact:\n  keys: [uses]\n');

            sources.adapter.next = { upserts, deletes: [], cursor: 'c1', complete: true };
            await indexer.index(dev, MANUAL);

            expect(await links()).toEqual([['content/a.md', 'content/e.md', 'internal']]);

            sources.adapter.next = { upserts, deletes: [], cursor: 'c2', complete: true };
            await indexer.index(dev, MANUAL);

            expect(await dependencies()).toEqual(['content/b.md', 'content/c.md']);

            sources.adapter.next = { upserts, deletes: [], cursor: 'c3', complete: true };
            await indexer.index(dev, MANUAL);

            expect(await dependencies()).toEqual(['content/d.md']);
        });

        it('backfills the links of an unchanged document indexed before them, without re-embedding it', async () => {
            expect.assertions(3);

            const document = TestFakes.sourceDocument('content/a.md', '## A\n\n[b](b.md)\n');

            sources.adapter.next = { upserts: [document], deletes: [], cursor: 'c1', complete: true };
            await indexer.index(dev, MANUAL);
            // As the migration leaves a document indexed before links existed.
            await postgres.query('DELETE FROM document_links');
            await postgres.query('UPDATE documents SET links_version = 0');
            ollama.requests.length = 0;

            sources.adapter.next = { upserts: [document], deletes: [], cursor: 'c2', complete: true };

            expect(await indexer.index(dev, MANUAL)).toMatchObject({ upserted: 0, unchanged: 1 });
            expect(await links()).toEqual([['content/a.md', 'content/b.md', 'internal']]);
            expect(ollama.requests).toHaveLength(0);
        });

        it('lists everything despite the stored cursor while a document\'s links are of an older version, then the cursor again', async () => {
            expect.assertions(1);

            sources.adapter.next = { upserts: [TestFakes.sourceDocument('content/a.md', '## A\n\n[b](b.md)\n')], deletes: [], cursor: 'c1', complete: true };
            await indexer.index(dev, MANUAL);
            // As the migration leaves a document indexed before links existed, cursor kept.
            await postgres.query('UPDATE documents SET links_version = 0');

            sources.adapter.next = { ...sources.adapter.next, cursor: 'c2' };
            await indexer.index(dev, MANUAL);
            await indexer.index(dev, MANUAL);

            expect(sources.adapter.cursors).toEqual([null, null, 'c2']);
        });

        it('goes back to the cursor when the only document with older links now holds a NUL byte', async () => {
            expect.assertions(1);

            sources.adapter.next = { upserts: [TestFakes.sourceDocument('content/a.md', '## A\n\n[b](b.md)\n')], deletes: [], cursor: 'c1', complete: true };
            await indexer.index(dev, MANUAL);
            // As the migration leaves a document indexed before links existed, cursor kept.
            await postgres.query('UPDATE documents SET links_version = 0');

            sources.adapter.next = { upserts: [TestFakes.sourceDocument('content/a.md', '## A\n\nNUL\0here\n', { version: 'c2' })], deletes: [], cursor: 'c2', complete: true };
            await indexer.index(dev, MANUAL);
            await indexer.index(dev, MANUAL);

            expect(sources.adapter.cursors).toEqual([null, null, 'c2']);
        });

        it('re-chunks every document while one was chunked by an older chunker, keeping unchanged chunks\' embeddings', async () => {
            expect.assertions(3);

            sources.adapter.next = { upserts: [TestFakes.sourceDocument('content/a.md', '## A\n\ntext\n')], deletes: [], cursor: 'c1', complete: true };
            await indexer.index(dev, MANUAL);
            // As the migration leaves a document chunked before the version was recorded, cursor kept.
            await postgres.query('UPDATE documents SET chunks_version = 0');
            ollama.requests.length = 0;

            sources.adapter.next = { ...sources.adapter.next, cursor: 'c2' };

            expect(await indexer.index(dev, MANUAL)).toMatchObject({ upserted: 0, unchanged: 1 });
            await indexer.index(dev, MANUAL);

            expect(sources.adapter.cursors).toEqual([null, null, 'c2']);
            expect(ollama.requests).toHaveLength(0);
        });

        it('goes back to the cursor when the only document of an older chunker now holds a NUL byte', async () => {
            expect.assertions(1);

            sources.adapter.next = { upserts: [TestFakes.sourceDocument('content/a.md', '## A\n\ntext\n')], deletes: [], cursor: 'c1', complete: true };
            await indexer.index(dev, MANUAL);
            await postgres.query('UPDATE documents SET chunks_version = 0');

            sources.adapter.next = { upserts: [TestFakes.sourceDocument('content/a.md', '## A\n\nNUL\0here\n', { version: 'c2' })], deletes: [], cursor: 'c2', complete: true };
            await indexer.index(dev, MANUAL);
            await indexer.index(dev, MANUAL);

            expect(sources.adapter.cursors).toEqual([null, null, 'c2']);
        });

        it('drops a deleted document\'s links with it', async () => {
            expect.assertions(1);

            sources.adapter.next = {
                upserts: [TestFakes.sourceDocument('content/a.md', '[b](b.md)\n'), TestFakes.sourceDocument('content/b.md', '[a](a.md)\n')],
                deletes: [],
                cursor: 'c1',
                complete: true
            };
            await indexer.index(dev, MANUAL);
            sources.adapter.next = { upserts: [], deletes: ['content/a.md'], cursor: 'c2', complete: false };
            await indexer.index(dev, MANUAL);

            expect(await links()).toEqual([['content/b.md', 'content/a.md', 'internal']]);
        });
    });
});
