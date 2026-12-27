import { PlatformTest } from '@tsed/platform-http/testing';
import { getSpec } from '@tsed/schema';
import { RequestError } from 'octokit';
import type SuperTest from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import { ConfigService } from '../services/ConfigService.js';
import { IndexingLoopService } from '../services/IndexingLoopService.js';
import { LinkExtractorService } from '../services/LinkExtractorService.js';
import { MarkdownChunkerService } from '../services/MarkdownChunkerService.js';
import type { DocumentLinkDTO } from '../storage/postgres/dto/DocumentLinkDTO.js';
import { DocumentRepository } from '../storage/postgres/DocumentRepository.js';
import { PostgresService } from '../storage/postgres/PostgresService.js';
import type { FakeSourceAdapterFactory } from '../test/FakeSourceAdapterFactory.js';
import { TestServers, type WritableServer } from '../test/TestServers.js';
import { CORPUS } from '../test/corpus.js';
import { FakeGitHubEndpoint } from '../test/FakeGitHubEndpoint.js';
import { TestFakes } from '../test/TestFakes.js';
import { TestSeed } from '../test/TestSeed.js';
import { TestTokens } from '../test/TestTokens.js';
import { API_ROLES, DEVELOPMENT_ROLES } from '../test/roles.js';
import { DocumentsController } from './DocumentsController.js';

describe('DocumentsController (integration)', () => {
    describe('GET /documents', () => {
        let request: SuperTest.Agent;
        let sources: FakeSourceAdapterFactory;

        const get = async (query: Record<string, string>, token?: string): Promise<SuperTest.Response> =>
            request.get('/documents').query(query).set('Authorization', `Bearer ${token ?? await TestTokens.reader()}`);

        beforeEach(async () => {
            ({ request, sources } = await TestServers.indexed());
        });
        afterEach(PlatformTest.reset);

        it('returns the whole document as indexed', async () => {
            expect.assertions(2);

            const [note] = CORPUS;
            const response = await get({ id: note.externalId });

            expect(response.status).toBe(200);
            expect(response.body).toEqual({
                kb: 'development',
                externalId: note.externalId,
                title: note.title,
                date: '2026-01-01',
                url: note.url,
                version: 'c1',
                metadata: note.metadata,
                computed: note.computed,
                content: note.content
            });
        });

        it('accepts a search result\'s anchor and returns the whole document', async () => {
            expect.assertions(2);

            const response = await get({ id: `${CORPUS[0].externalId}#fact` });

            expect(response.status).toBe(200);
            expect(response.body.externalId).toBe(CORPUS[0].externalId);
        });

        it('finds a path that itself holds a #, with or without an anchor', async () => {
            expect.assertions(2);

            const id = 'raw/2026-01-09-c#-notes.md';

            await TestSeed.seedDocument(TestSeed.documentDTO(id), [TestSeed.chunkDTO(0, 'Fact', 'A path may hold a hash.')]);

            expect((await get({ id })).body.externalId).toBe(id);
            expect((await get({ id: `${id}#fact` })).body.externalId).toBe(id);
        });

        it('answers 503 for a knowledge base without a valid id in kb.yaml', async () => {
            expect.assertions(1);

            sources.adapter.kbYaml = null;

            expect((await get({ id: CORPUS[0].externalId, kb: 'development' })).status).toBe(503);
        });

        it('answers 404 for an id nobody holds', async () => {
            expect.assertions(1);

            expect((await get({ id: 'raw/missing.md' })).status).toBe(404);
        });

        it('answers 404 for a knowledge base the caller cannot read', async () => {
            expect.assertions(1);

            expect((await get({ id: CORPUS[0].externalId, kb: 'home' })).status).toBe(404);
        });

        it('refuses without a credential and without the reader role', async () => {
            expect.assertions(2);

            expect((await request.get('/documents').query({ id: CORPUS[0].externalId })).status).toBe(401);
            expect((await get({ id: CORPUS[0].externalId }, await TestTokens.noRole())).status).toBe(403);
        });

        it('refuses a forged, foreign, expired or non-bearer credential with 401, saying nothing about why', async () => {
            const credentials = await TestTokens.refusedCredentials();

            expect.assertions(credentials.length * 2);

            for (const [reason, authorization] of credentials) {
                const response = await request.get('/documents').query({ id: CORPUS[0].externalId }).set('Authorization', authorization);

                expect(response.status, reason).toBe(401);
                expect(JSON.stringify(response.body), reason).not.toContain(TestTokens.FOREIGN_AUDIENCE);
            }
        });
    });

    describe('GET /documents/list', () => {
        let request: SuperTest.Agent;
        let sources: FakeSourceAdapterFactory;

        const list = async (query: Record<string, string | number>, token?: string): Promise<SuperTest.Response> =>
            request.get('/documents/list').query(query).set('Authorization', `Bearer ${token ?? await TestTokens.reader()}`);
        const sortedPaths = CORPUS.map((document) => document.externalId).sort();

        beforeEach(async () => {
            ({ request, sources } = await TestServers.indexed());
        });
        afterEach(PlatformTest.reset);
        afterEach(() => vi.restoreAllMocks());

        it('lists every readable document in path order, without content', async () => {
            expect.assertions(3);

            const [note] = CORPUS;
            const response = await list({});

            expect(response.status).toBe(200);
            expect(response.body.documents.map((document: { path: string }) => document.path)).toEqual(sortedPaths);
            expect(response.body.documents.find((document: { path: string }) => document.path === note.externalId)).toEqual({
                kb: 'development',
                path: note.externalId,
                title: note.title,
                version: 'c1',
                url: note.url,
                metadata: note.metadata,
                computed: note.computed
            });
        });

        it('pages through all of them with nextCursor, null on the last page', async () => {
            expect.assertions(2);

            const seen: string[] = [];
            let cursor: string | null = null;

            do {
                const response = await list({ limit: 3, ...(cursor === null ? {} : { cursor }) });

                seen.push(...response.body.documents.map((document: { path: string }) => document.path));
                ({ nextCursor: cursor } = response.body);
            } while (cursor !== null);

            expect(seen).toEqual(sortedPaths);
            expect(seen).toHaveLength(CORPUS.length);
        });

        it('narrows by prefix and by metadata filter, as search filters', async () => {
            expect.assertions(2);

            const specs = await list({ prefix: 'content/specs/' });
            const filtered = await list({ filter: 'area:notes,type:decision' });

            expect(specs.body.documents.map((document: { path: string }) => document.path))
                .toEqual(sortedPaths.filter((path) => path.startsWith('content/specs/')));
            expect(filtered.body.documents.map((document: { path: string }) => document.path))
                .toEqual(['content/notes/backups-are-dumps.md', 'content/notes/backups-to-r2.md']);
        });

        it('answers 503 for a named knowledge base without a valid id in kb.yaml', async () => {
            expect.assertions(1);

            sources.adapter.kbYaml = null;

            expect((await list({ kb: 'development' })).status).toBe(503);
        });

        it('leaves out a knowledge base without a valid id in kb.yaml when none is named', async () => {
            expect.assertions(2);

            const configService = PlatformTest.get<ConfigService>(ConfigService);
            const { config } = configService;
            const [development] = config.knowledgeBases;
            const adapter = sources.adapter;

            vi.spyOn(configService, 'config', 'get').mockReturnValue({ ...config, knowledgeBases: [development, { ...development, id: 'other' }] });
            // `development`, which holds the corpus, has no `kb.yaml`; `other`, which holds nothing, has one.
            vi.spyOn(sources, 'get').mockImplementation((...args: unknown[]) =>
                (args[0] as KnowledgeBaseConfig).id === 'development' ? { changes: adapter.changes } : adapter);

            const response = await list({});

            expect(response.status).toBe(200);
            expect(response.body.documents).toEqual([]);
        });

        it('answers 400 for a filter that is not key:value and for a cursor it did not hand out', async () => {
            expect.assertions(2);

            expect((await list({ filter: 'area' })).status).toBe(400);
            expect((await list({ cursor: 'not-a-cursor' })).status).toBe(400);
        });

        it('answers 404 for a knowledge base the caller cannot read, the same as for one that does not exist', async () => {
            expect.assertions(2);

            expect((await list({ kb: 'home' })).status).toBe(404);
            expect((await list({ kb: 'development,nope' })).status).toBe(404);
        });

        it('refuses without a credential and without the reader role', async () => {
            expect.assertions(2);

            expect((await request.get('/documents/list')).status).toBe(401);
            expect((await list({}, await TestTokens.noRole())).status).toBe(403);
        });
    });

    describe('GET /documents/links', () => {
        const TARGET = 'content/notes/target.md';
        const SOURCE = 'mirror/homelab/docs/source.md';

        let request: SuperTest.Agent;
        let sources: FakeSourceAdapterFactory;

        const links = async (query: Record<string, string>, token?: string): Promise<SuperTest.Response> =>
            request.get('/documents/links').query(query).set('Authorization', `Bearer ${token ?? await TestTokens.reader()}`);
        const seed = (kb: string, id: string, outgoing: DocumentLinkDTO[] = []): Promise<unknown> =>
            PlatformTest.get<DocumentRepository>(DocumentRepository)
                .upsert(TestSeed.documentDTO(id, { kb }), 'english', [], outgoing, LinkExtractorService.VERSION, MarkdownChunkerService.VERSION);

        beforeEach(async () => {
            ({ request, sources } = await TestServers.indexed());

            const configService = PlatformTest.get<ConfigService>(ConfigService);
            const { config } = configService;
            const [development] = config.knowledgeBases;
            const adapter = sources.adapter;
            const other = {
                changes: adapter.changes,
                head: (): Promise<string> => Promise.resolve('o1'),
                file: (): Promise<{ content: string; version: string }> => Promise.resolve({ content: 'id: business\n', version: 'o1' })
            };

            // A second knowledge base, which the caller holds no level in; its link id is not its config id.
            vi.spyOn(configService, 'config', 'get').mockReturnValue({
                ...config,
                knowledgeBases: [development, { ...development, id: 'other', roles: { READER: ['x'], EDITOR: ['x'], ADMIN: ['x'] } }]
            });
            vi.spyOn(sources, 'get').mockImplementation((...args: unknown[]) =>
                (args[0] as KnowledgeBaseConfig).id === 'other' ? other : adapter);
            await PlatformTest.get<PostgresService>(PostgresService).query(
                `INSERT INTO knowledge_bases (id, source, ts_config) VALUES ('other', 'GIT', 'english') ON CONFLICT DO NOTHING`
            );
        });
        afterEach(async () => {
            await PlatformTest.get<PostgresService>(PostgresService).query(`DELETE FROM knowledge_bases WHERE id = 'other'`);
            await PlatformTest.reset();
            vi.restoreAllMocks();
        });

        it('returns backlinks from every knowledge base, named by link id', async () => {
            expect.assertions(2);

            await seed('development', TARGET);
            await seed('development', SOURCE, [TestSeed.linkDTO(TARGET, { targetKb: 'development', state: 'kb' })]);
            await seed('other', 'content/a.md', [
                TestSeed.linkDTO(TARGET, { targetKb: 'development', anchor: 'fact', state: 'kb' }),
                // A path in another knowledge base names that one's document, not this one.
                TestSeed.linkDTO(TARGET)
            ]);

            const response = await links({ kb: 'development', id: TARGET });

            expect(response.status).toBe(200);
            expect(response.body).toEqual({
                forward: [],
                backlinks: [
                    { kb: 'development', id: SOURCE, anchor: null, origin: 'body', title: SOURCE },
                    // A knowledge base the caller cannot read: ids only.
                    { kb: 'business', id: 'content/a.md', anchor: 'fact', origin: 'body', title: null }
                ]
            });
        });

        it('says of each forward link whether its target exists, and why not', async () => {
            expect.assertions(2);

            const url = 'https://example.test/page';

            await seed('other', 'content/a.md');
            await seed('development', TARGET);
            await seed('development', SOURCE, [
                TestSeed.linkDTO(TARGET),
                TestSeed.linkDTO('content/a.md', { targetKb: 'business', state: 'kb' }),
                TestSeed.linkDTO('content/gone.md'),
                TestSeed.linkDTO('content/a.md', { targetKb: 'nobody', state: 'kb' }),
                TestSeed.linkDTO('mirror/other-repo/a.md', { state: 'outside-mirror' }),
                TestSeed.linkDTO(url, { url, state: 'external' })
            ]);

            const response = await links({ kb: 'development', id: SOURCE });
            const entry = (kb: string | null, id: string | null, exists: boolean | null, reason: string | null = null, title: string | null = null): object =>
                ({ kb, id, url: null, anchor: null, origin: 'body', exists, reason, title });

            expect(response.status).toBe(200);
            expect(response.body.forward).toEqual([
                entry('development', TARGET, true, null, TARGET),
                entry('business', 'content/a.md', true),
                entry('development', 'content/gone.md', false, 'missing'),
                entry('nobody', 'content/a.md', false, 'unknown-kb'),
                entry('development', 'mirror/other-repo/a.md', false, 'outside-mirror'),
                { ...entry(null, null, null), url }
            ]);
        });

        it('adds the metadata and computed of the documents behind the links with `include`, null for none or an unreadable one', async () => {
            expect.assertions(3);

            await seed('other', 'content/a.md');
            await seed('development', TARGET);
            await seed('development', SOURCE, [
                TestSeed.linkDTO(TARGET),
                TestSeed.linkDTO('content/a.md', { targetKb: 'business', state: 'kb' }),
                TestSeed.linkDTO('content/gone.md')
            ]);

            const response = await links({ kb: 'development', id: SOURCE, include: 'metadata,computed' });
            const extras = response.body.forward.map((link: { metadata?: unknown; computed?: unknown }) => [link.metadata, link.computed]);

            expect(response.status).toBe(200);
            expect(extras).toEqual([[{}, { area: 'content' }], [null, null], [null, null]]);
            expect((await links({ kb: 'development', id: SOURCE, include: 'external' })).status).toBe(400);
        });

        it('shows the dependencies the knowledge base declares, a mistyped one as missing', async () => {
            expect.assertions(1);

            const { adapter } = sources;

            adapter.seed('c2', 'kb.yaml', 'id: development\nimpact:\n  keys: [needs]\n');
            adapter.next = {
                upserts: [
                    TestFakes.sourceDocument(TARGET, '# Target\n', { title: 'Target' }),
                    TestFakes.sourceDocument('content/notes/a.md', '---\nneeds: ["[[notes/target#Why]]", tarrget.md]\nuses: target.md\n---\n# A\n')
                ],
                deletes: [],
                cursor: 'c2',
                complete: true
            };
            await PlatformTest.get<IndexingLoopService>(IndexingLoopService).run({ knowledgeBases: ['development'], full: false, manual: true });

            const origin = 'frontmatter:needs';

            expect((await links({ kb: 'development', id: 'content/notes/a.md' })).body.forward).toEqual([
                { kb: 'development', id: TARGET, url: null, anchor: 'Why', origin, exists: true, reason: null, title: 'Target' },
                { kb: 'development', id: 'content/notes/tarrget.md', url: null, anchor: null, origin, exists: false, reason: 'missing', title: null }
            ]);
        });

        it('answers 404 for a missing document and 403 without the reader level', async () => {
            expect.assertions(2);

            expect((await links({ kb: 'development', id: 'content/gone.md' })).status).toBe(404);
            expect((await links({ kb: 'development', id: TARGET }, await TestTokens.with(DEVELOPMENT_ROLES.ADMIN))).status).toBe(403);
        });
    });

    describe('GET /documents/impact', () => {
        const RULE = 'content/rules/limit.md';
        const PROCESS = 'content/processes/checkout.md';
        const SCREEN = 'content/screens/cart.md';

        let request: SuperTest.Agent;
        let sources: FakeSourceAdapterFactory;

        const impact = async (query: Record<string, string | string[]>, token?: string): Promise<SuperTest.Response> =>
            request.get('/documents/impact').query(query).set('Authorization', `Bearer ${token ?? await TestTokens.reader()}`);
        /** Indexes these frontmatters under a `kb.yaml` with this `impact` block. */
        const index = async (block: string, documents: Record<string, string>): Promise<void> => {
            sources.adapter.seed('c2', 'kb.yaml', `id: development\n${block}`);
            sources.adapter.next = {
                upserts: Object.entries(documents).map(([id, frontmatter]) => TestFakes.sourceDocument(id, `---\n${frontmatter}\n---\n# ${id}\n`, { title: id })),
                deletes: [],
                cursor: 'c2',
                complete: true
            };
            await PlatformTest.get<IndexingLoopService>(IndexingLoopService).run({ knowledgeBases: ['development'], full: false, manual: true });
        };

        beforeEach(async () => {
            ({ request, sources } = await TestServers.indexed());
        });
        afterEach(async () => {
            await PlatformTest.get<PostgresService>(PostgresService).query(`DELETE FROM knowledge_bases WHERE id = 'other'`);
            await PlatformTest.reset();
            vi.restoreAllMocks();
        });

        it('lists what depends on the documents, directly or through others, by the declared keys only', async () => {
            expect.assertions(4);

            await index('impact:\n  keys: [needs]\n', {
                [RULE]: 'type: rule',
                [PROCESS]: 'needs: "[[rules/limit]]"',
                [SCREEN]: 'needs: ../processes/checkout.md',
                'content/notes/mention.md': 'uses: ../rules/limit.md\nsuperseded_by: ../rules/limit.md'
            });

            const response = await impact({ kb: 'development', id: RULE });

            expect(response.status).toBe(200);
            expect(response.body).toEqual({
                dependents: [
                    { kb: 'development', id: PROCESS, title: PROCESS, distance: 1, via: [{ kb: 'development', id: RULE }] },
                    { kb: 'development', id: SCREEN, title: SCREEN, distance: 2, via: [{ kb: 'development', id: PROCESS }] }
                ]
            });
            expect((await impact({ kb: 'development', id: [RULE, PROCESS] })).body.dependents).toEqual([
                { kb: 'development', id: SCREEN, title: SCREEN, distance: 1, via: [{ kb: 'development', id: PROCESS }] }
            ]);
            expect((await impact({ kb: 'development', id: SCREEN })).body).toEqual({ dependents: [] });
        });

        it('goes through a knowledge base the caller may not read, showing its ids only', async () => {
            expect.assertions(1);

            await index('impact:\n  keys: []\n', { [RULE]: 'type: rule', [SCREEN]: 'type: screen' });

            const configService = PlatformTest.get<ConfigService>(ConfigService);
            const { config } = configService;
            const [development] = config.knowledgeBases;
            const { adapter } = sources;
            const other = {
                changes: adapter.changes,
                head: (): Promise<string> => Promise.resolve('o1'),
                file: (): Promise<{ content: string; version: string }> => Promise.resolve({ content: 'id: business\n', version: 'o1' })
            };
            const seed = (kb: string, id: string, target: DocumentLinkDTO): Promise<unknown> => PlatformTest.get<DocumentRepository>(DocumentRepository)
                .upsert(TestSeed.documentDTO(id, { kb, metadata: { type: 'x' } }), 'english', [], [target], LinkExtractorService.VERSION, MarkdownChunkerService.VERSION);

            vi.spyOn(configService, 'config', 'get').mockReturnValue({
                ...config,
                knowledgeBases: [development, { ...development, id: 'other', roles: { READER: ['x'], EDITOR: ['x'], ADMIN: ['x'] } }]
            });
            vi.spyOn(sources, 'get').mockImplementation((...args: unknown[]) =>
                (args[0] as KnowledgeBaseConfig).id === 'other' ? other : adapter);
            await PlatformTest.get<PostgresService>(PostgresService).query(
                `INSERT INTO knowledge_bases (id, source, ts_config) VALUES ('other', 'GIT', 'english') ON CONFLICT DO NOTHING`
            );
            await seed('other', PROCESS, TestSeed.linkDTO(RULE, { targetKb: 'development', state: 'kb', dependency: true }));
            await seed('development', SCREEN, TestSeed.linkDTO(PROCESS, { targetKb: 'business', state: 'kb', dependency: true }));

            expect((await impact({ kb: 'development', id: RULE, include: 'metadata' })).body.dependents).toEqual([
                { kb: 'business', id: PROCESS, title: null, distance: 1, via: [{ kb: 'development', id: RULE }], metadata: null },
                { kb: 'development', id: SCREEN, title: SCREEN, distance: 2, via: [{ kb: 'business', id: PROCESS }], metadata: { type: 'x' } }
            ]);
        });

        it('answers 501 without an impact block, never an empty list', async () => {
            expect.assertions(2);

            const response = await impact({ kb: 'development', id: CORPUS[0].externalId });

            expect(response.status).toBe(501);
            expect(response.body.message).toContain('Impact is not configured');
        });

        it('answers 404 naming the ids that are not indexed', async () => {
            expect.assertions(2);

            await index('impact:\n  keys: [needs]\n', { [RULE]: 'type: rule' });

            const response = await impact({ kb: 'development', id: [RULE, 'content/gone.md', 'content/lost.md'] });

            expect(response.status).toBe(404);
            expect(response.body.message).toBe('Document not found: content/gone.md, content/lost.md');
        });

        it('takes 100 ids and no more', async () => {
            expect.assertions(3);

            const ids = Array.from({ length: 101 }, (_, position) => `content/n${position}.md`);

            await index('impact:\n  keys: [needs]\n', { ...Object.fromEntries(ids.map((id) => [id, 'type: rule'])), [PROCESS]: 'needs: /n99.md' });

            const response = await impact({ kb: 'development', id: ids.slice(0, 100) });

            expect(response.status).toBe(200);
            expect(response.body.dependents.map((found: { id: string }) => found.id)).toEqual([PROCESS]);
            expect((await impact({ kb: 'development', id: ids })).status).toBe(400);
        });

        it('answers 400 without an id and for an unknown include, 404 for a knowledge base the caller may not read', async () => {
            expect.assertions(4);

            expect((await impact({ kb: 'development' })).status).toBe(400);
            expect((await impact({ kb: 'development', id: '' })).status).toBe(400);
            expect((await impact({ kb: 'development', id: RULE, include: 'content' })).status).toBe(400);
            expect((await impact({ kb: 'nowhere', id: RULE })).status).toBe(404);
        });

        it('answers 403 without the reader level', async () => {
            expect.assertions(1);

            expect((await impact({ kb: 'development', id: RULE }, await TestTokens.with(DEVELOPMENT_ROLES.EDITOR))).status).toBe(403);
        });
    });

    describe('GET /documents/graph', () => {
        const URL = 'https://example.test/page';

        let request: SuperTest.Agent;

        const graph = async (query: Record<string, string | string[]>, token?: string): Promise<SuperTest.Response> =>
            request.get('/documents/graph').query(query).set('Authorization', `Bearer ${token ?? await TestTokens.reader()}`);
        const seed = (kb: string, id: string, outgoing: DocumentLinkDTO[] = [], overrides: Parameters<typeof TestSeed.documentDTO>[1] = {}): Promise<unknown> =>
            PlatformTest.get<DocumentRepository>(DocumentRepository)
                .upsert(TestSeed.documentDTO(id, { kb, ...overrides }), 'english', [], outgoing, LinkExtractorService.VERSION, MarkdownChunkerService.VERSION);
        const doc = (id: string, fields: object): object => ({ id: `kb:${id}`, kind: 'doc', kb: id.split('/')[0], docId: id.slice(id.indexOf('/') + 1), title: id.slice(id.indexOf('/') + 1), ...fields });

        /** A second knowledge base, link id `business`, which the caller reads when `readable`. */
        const addOther = async (readable: boolean): Promise<void> => {
            let sources: FakeSourceAdapterFactory;

            ({ request, sources } = await TestServers.indexed());

            const configService = PlatformTest.get<ConfigService>(ConfigService);
            const { config } = configService;
            const [development] = config.knowledgeBases;
            const adapter = sources.adapter;
            const other = {
                changes: adapter.changes,
                head: (): Promise<string> => Promise.resolve('o1'),
                file: (): Promise<{ content: string; version: string }> => Promise.resolve({ content: 'id: business\n', version: 'o1' })
            };
            const roles = readable ? development.roles : { READER: ['x'], EDITOR: ['x'], ADMIN: ['x'] };

            vi.spyOn(configService, 'config', 'get').mockReturnValue({ ...config, knowledgeBases: [development, { ...development, id: 'other', roles }] });
            vi.spyOn(sources, 'get').mockImplementation((...args: unknown[]) =>
                (args[0] as KnowledgeBaseConfig).id === 'other' ? other : adapter);
            await PlatformTest.get<PostgresService>(PostgresService).query(
                `INSERT INTO knowledge_bases (id, source, ts_config) VALUES ('other', 'GIT', 'english') ON CONFLICT DO NOTHING`
            );
            await TestSeed.truncateIndex();
        };

        afterEach(async () => {
            await PlatformTest.get<PostgresService>(PostgresService).query(`DELETE FROM knowledge_bases WHERE id = 'other'`);
            await PlatformTest.reset();
            vi.restoreAllMocks();
        });

        it('returns the whole graph of the readable knowledge bases: documents, missing targets with their reason, degrees, orphans and hubs', async () => {
            expect.assertions(2);

            await addOther(true);
            await seed('development', 'content/b.md', [], { title: 'B', metadata: { type: 'spec' } });
            await seed('development', 'content/lonely.md');
            await seed('other', 'content/c.md', [TestSeed.linkDTO('content/b.md', { targetKb: 'development', state: 'kb' })]);
            await seed('development', 'content/a.md', [
                TestSeed.linkDTO('content/b.md'),
                TestSeed.linkDTO('content/b.md', { anchor: 'x' }),
                TestSeed.linkDTO('content/c.md', { targetKb: 'business', state: 'kb' }),
                TestSeed.linkDTO('content/gone.md'),
                TestSeed.linkDTO('content/c.md', { targetKb: 'nobody', state: 'kb' }),
                TestSeed.linkDTO('mirror/other-repo/a.md', { state: 'outside-mirror' }),
                TestSeed.linkDTO(URL, { url: URL, state: 'external' })
            ]);

            const response = await graph({});

            expect(response.status).toBe(200);
            expect(response.body).toEqual({
                nodes: [
                    doc('development/content/a.md', { in: 0, out: 5, external: 1 }),
                    { ...doc('development/content/b.md', { in: 2, out: 0, external: 0 }), title: 'B' },
                    doc('development/content/lonely.md', { in: 0, out: 0, external: 0 }),
                    doc('business/content/c.md', { in: 1, out: 1, external: 0 }),
                    { id: 'kb:development/content/gone.md', kind: 'missing', kb: 'development', docId: 'content/gone.md', reason: 'missing' },
                    { id: 'kb:development/mirror/other-repo/a.md', kind: 'missing', kb: 'development', docId: 'mirror/other-repo/a.md', reason: 'outside-mirror' },
                    { id: 'kb:nobody/content/c.md', kind: 'missing', kb: 'nobody', docId: 'content/c.md', reason: 'unknown-kb' }
                ],
                links: [
                    { source: 'kb:development/content/a.md', target: 'kb:development/content/b.md', count: 2 },
                    { source: 'kb:development/content/a.md', target: 'kb:development/content/gone.md', count: 1 },
                    { source: 'kb:development/content/a.md', target: 'kb:development/mirror/other-repo/a.md', count: 1 },
                    { source: 'kb:development/content/a.md', target: 'kb:business/content/c.md', count: 1 },
                    { source: 'kb:development/content/a.md', target: 'kb:nobody/content/c.md', count: 1 },
                    { source: 'kb:business/content/c.md', target: 'kb:development/content/b.md', count: 1 }
                ],
                orphans: ['kb:development/content/lonely.md'],
                hubs: [{ id: 'kb:development/content/b.md', in: 2 }, { id: 'kb:business/content/c.md', in: 1 }]
            });
        });

        it('shows a knowledge base the caller may not read as one opaque node, with no title, id or dead state of its own', async () => {
            expect.assertions(2);

            await addOther(false);
            await seed('development', 'content/a.md', [
                TestSeed.linkDTO('content/c.md', { targetKb: 'business', state: 'kb' }),
                TestSeed.linkDTO('content/never-indexed.md', { targetKb: 'business', state: 'kb' })
            ]);
            await seed('other', 'content/c.md', [TestSeed.linkDTO('content/a.md', { targetKb: 'development', state: 'kb' })]);

            const response = await graph({});

            expect(response.status).toBe(200);
            expect(response.body).toEqual({
                nodes: [
                    doc('development/content/a.md', { in: 1, out: 1, external: 0 }),
                    { id: 'kb:business', kind: 'hidden', kb: 'business' }
                ],
                links: [
                    { source: 'kb:development/content/a.md', target: 'kb:business', count: 2 },
                    { source: 'kb:business', target: 'kb:development/content/a.md', count: 1 }
                ],
                orphans: [],
                hubs: [{ id: 'kb:development/content/a.md', in: 1 }]
            });
        });

        it('slices by kb: a link into a readable knowledge base outside the slice is left out', async () => {
            expect.assertions(3);

            await addOther(true);
            await seed('other', 'content/c.md');
            await seed('development', 'content/a.md', [TestSeed.linkDTO('content/c.md', { targetKb: 'business', state: 'kb' })]);

            const slice = await graph({ kb: 'development' });
            const both = await graph({ kb: 'development,other' });

            expect(slice.body.nodes.map((entry: { id: string }) => entry.id)).toEqual(['kb:development/content/a.md']);
            expect(slice.body.links).toEqual([]);
            expect(both.body.links).toEqual([{ source: 'kb:development/content/a.md', target: 'kb:business/content/c.md', count: 1 }]);
        });

        it('adds the metadata and computed fields of each document on request', async () => {
            expect.assertions(2);

            ({ request } = await TestServers.indexed());
            await TestSeed.truncateIndex();
            await seed('development', 'content/a.md', [], { metadata: { type: 'spec', description: 'About a' }, content: '---\ntype: spec\n---\n# A\nbody' });

            const response = await graph({ include: 'metadata,computed' });
            const lean = await graph({});

            expect(response.body.nodes[0]).toEqual(expect.objectContaining({ metadata: { type: 'spec', description: 'About a' }, computed: { area: 'content' } }));
            expect(Object.keys(lean.body.nodes[0])).not.toEqual(expect.arrayContaining(['metadata']));
        });

        it('adds the URLs the readable documents link to on request, hanging on a neighbourhood without being walked through', async () => {
            expect.assertions(5);

            const hidden = 'https://private.test/page';
            const external = (url: string): DocumentLinkDTO => TestSeed.linkDTO(url, { url, state: 'external' });

            await addOther(false);
            await seed('other', 'content/c.md', [external(hidden)]);
            await seed('development', 'content/a.md', [external(URL), external(URL)]);
            await seed('development', 'content/b.md', [external(URL)]);

            const all = await graph({ include: 'external' });
            const near = await graph({ include: 'external', around: 'kb:development/content/a.md', depth: '3' });

            expect(all.body.nodes).toEqual([
                doc('development/content/a.md', { in: 0, out: 0, external: 2 }),
                doc('development/content/b.md', { in: 0, out: 0, external: 1 }),
                { id: URL, kind: 'external', in: 2 }
            ]);
            expect(all.body.links).toEqual([
                { source: 'kb:development/content/a.md', target: URL, count: 2 },
                { source: 'kb:development/content/b.md', target: URL, count: 1 }
            ]);
            expect(near.body.nodes.map((entry: { id: string }) => entry.id)).toEqual(['kb:development/content/a.md', URL]);
            expect(near.body.links).toEqual([{ source: 'kb:development/content/a.md', target: URL, count: 2 }]);
            expect((await graph({ include: 'external', around: URL })).status).toBe(404);
        });

        it('narrows to the neighbourhood of a document with around and depth, across knowledge bases', async () => {
            expect.assertions(5);

            await addOther(true);
            await seed('other', 'content/c.md', [TestSeed.linkDTO('content/d.md')]);
            await seed('other', 'content/d.md');
            await seed('development', 'content/b.md', [TestSeed.linkDTO('content/c.md', { targetKb: 'business', state: 'kb' })]);
            await seed('development', 'content/a.md', [TestSeed.linkDTO('content/b.md')]);
            await seed('development', 'content/lonely.md');

            const ids = (response: SuperTest.Response): string[] => response.body.nodes.map((entry: { id: string }) => entry.id);
            const one = await graph({ around: 'kb:development/content/a.md', depth: '1' });
            const two = await graph({ around: 'kb:development/content/a.md' });
            const three = await graph({ around: 'kb:development/content/a.md', depth: '3' });

            expect(ids(one)).toEqual(['kb:development/content/a.md', 'kb:development/content/b.md']);
            expect(ids(two)).toEqual(['kb:development/content/a.md', 'kb:development/content/b.md', 'kb:business/content/c.md']);
            expect(ids(three)).toEqual(['kb:development/content/a.md', 'kb:development/content/b.md', 'kb:business/content/c.md', 'kb:business/content/d.md']);
            expect(three.body.links).toHaveLength(3);
            expect(three.body.orphans).toEqual([]);
        });

        it('does not walk through a knowledge base the caller may not read: it stays one hidden node at the edge', async () => {
            expect.assertions(2);

            await addOther(false);
            await seed('development', 'content/a.md', [TestSeed.linkDTO('content/c.md', { targetKb: 'business', state: 'kb' })]);
            await seed('development', 'content/z.md');
            await seed('other', 'content/c.md', [TestSeed.linkDTO('content/z.md', { targetKb: 'development', state: 'kb' })]);

            const response = await graph({ around: 'kb:development/content/a.md', depth: '3' });

            expect(response.body.nodes.map((entry: { id: string }) => entry.id)).toEqual(['kb:development/content/a.md', 'kb:business']);
            expect(response.body.links).toEqual([{ source: 'kb:development/content/a.md', target: 'kb:business', count: 1 }]);
        });

        it('answers 404 for an around that is unreadable, outside kb, not indexed or not a node id, and 400 for a depth out of 1 to 3', async () => {
            expect.assertions(7);

            await addOther(false);
            await seed('development', 'content/a.md');
            await seed('other', 'content/c.md');

            expect((await graph({ around: 'kb:business/content/c.md' })).status).toBe(404);
            expect((await graph({ around: 'kb:development/content/none.md' })).status).toBe(404);
            expect((await graph({ around: 'content/a.md' })).status).toBe(404);
            expect((await graph({ around: 'kb:development/content/a.md', kb: 'nobody' })).status).toBe(404);
            expect((await graph({ around: 'kb:development/content/a.md', depth: '0' })).status).toBe(400);
            expect((await graph({ around: 'kb:development/content/a.md', depth: '4' })).status).toBe(400);
            expect((await graph({ around: 'kb:development/content/a.md', depth: '2' })).status).toBe(200);
        });

        it('keeps the documents matching the repeatable filter: one key any of, several keys all of, links to the others dropped', async () => {
            expect.assertions(8);

            ({ request } = await TestServers.indexed());
            await TestSeed.truncateIndex();
            await seed('development', 'content/a.md', [TestSeed.linkDTO('content/b.md'), TestSeed.linkDTO('content/c.md'), TestSeed.linkDTO('content/gone.md'), TestSeed.linkDTO(URL, { url: URL, state: 'external' })], { metadata: { type: 'spec', status: 'draft' } });
            await seed('development', 'content/b.md', [], { metadata: { type: 'decision', status: 'draft' } });
            await seed('development', 'content/c.md', [TestSeed.linkDTO('content/nowhere.md')], { metadata: { type: 'gotcha', status: 'final' } });

            const ids = (response: SuperTest.Response): string[] => response.body.nodes.map((entry: { id: string }) => entry.id);
            const one = await graph({ filter: 'metadata.type:spec' });
            const any = await graph({ filter: ['metadata.type:spec', 'metadata.type:decision'], include: 'external' });
            const all = await graph({ filter: ['metadata.type:spec', 'metadata.type:decision', 'metadata.status:final'] });
            const computed = await graph({ filter: 'computed.area:content' });
            const near = await graph({ filter: 'metadata.type:gotcha', around: 'kb:development/content/b.md', depth: '1' });

            expect(ids(one)).toEqual(['kb:development/content/a.md', 'kb:development/content/gone.md']);
            expect(one.body.links).toEqual([{ source: 'kb:development/content/a.md', target: 'kb:development/content/gone.md', count: 1 }]);
            expect(ids(any)).toEqual(['kb:development/content/a.md', 'kb:development/content/b.md', 'kb:development/content/gone.md', URL]);
            expect(all.body.nodes).toEqual([]);
            expect(computed.body.nodes).toHaveLength(5);
            expect(ids(near)).toEqual(['kb:development/content/b.md']);
            expect(near.body.links).toEqual([]);
            expect(ids(await graph({ filter: 'metadata.type:spec', around: 'kb:development/content/a.md', depth: '1' }))).toEqual(['kb:development/content/a.md', 'kb:development/content/gone.md']);
        });

        it('answers 400 for a malformed filter or a source that is neither metadata nor computed', async () => {
            expect.assertions(3);

            ({ request } = await TestServers.indexed());

            expect((await graph({ filter: 'type:spec' })).status).toBe(400);
            expect((await graph({ filter: 'frontmatter.type:spec' })).status).toBe(400);
            expect((await graph({ filter: ['metadata.type:spec', 'metadata.type'] })).status).toBe(400);
        });

        it('answers 403 without the reader level in any knowledge base, 404 for a knowledge base it may not read, 400 for an unknown include', async () => {
            expect.assertions(5);

            ({ request } = await TestServers.indexed());

            expect((await graph({}, await TestTokens.noRole())).status).toBe(403);
            expect((await graph({ kb: 'development' }, await TestTokens.noRole())).status).toBe(404);
            expect((await graph({ kb: 'nobody' })).status).toBe(404);
            expect((await graph({ include: 'metadata,content' })).status).toBe(400);
            expect((await request.get('/documents/graph')).status).toBe(401);
        });
    });

    describe('GET /documents/facets', () => {
        let request: SuperTest.Agent;

        const facets = async (query: Record<string, string>, token?: string): Promise<SuperTest.Response> =>
            request.get('/documents/facets').query(query).set('Authorization', `Bearer ${token ?? await TestTokens.reader()}`);
        const seed = (kb: string, id: string, metadata: Record<string, unknown>): Promise<unknown> =>
            PlatformTest.get<DocumentRepository>(DocumentRepository)
                .upsert(TestSeed.documentDTO(id, { kb, metadata }), 'english', [], [], LinkExtractorService.VERSION, MarkdownChunkerService.VERSION);

        beforeEach(async () => {
            ({ request } = await TestServers.indexed());
            await TestSeed.truncateIndex();
            await seed('development', 'content/a.md', { type: 'spec', status: 'draft' });
            await seed('development', 'content/b.md', { type: 'spec', status: 'done' });
            await seed('development', 'content/c.md', { type: 'note', repos: ['x'] });
        });
        afterEach(async () => {
            await PlatformTest.get<PostgresService>(PostgresService).query(`DELETE FROM knowledge_bases WHERE id = 'other'`);
            await PlatformTest.reset();
            vi.restoreAllMocks();
        });

        it('lists each key with its values and counts, metadata before computed, arrays left out', async () => {
            expect.assertions(2);

            const response = await facets({});

            expect(response.status).toBe(200);
            expect(response.body).toEqual({
                facets: [
                    { source: 'metadata', key: 'status', distinct: 2, values: [{ value: 'done', documents: 1 }, { value: 'draft', documents: 1 }] },
                    { source: 'metadata', key: 'type', distinct: 2, values: [{ value: 'spec', documents: 2 }, { value: 'note', documents: 1 }] },
                    { source: 'computed', key: 'area', distinct: 1, values: [{ value: 'content', documents: 3 }] }
                ]
            });
        });

        it('lists a key with more distinct values than facets.maxDistinctValues by its count, values null', async () => {
            expect.assertions(2);

            const configService = PlatformTest.get<ConfigService>(ConfigService);
            const { config } = configService;

            vi.spyOn(configService, 'config', 'get').mockReturnValue({ ...config, facets: { maxDistinctValues: 1 } });

            const response = await facets({ kb: 'development' });

            expect(response.status).toBe(200);
            expect(response.body.facets).toEqual([
                { source: 'metadata', key: 'status', distinct: 2, values: null },
                { source: 'metadata', key: 'type', distinct: 2, values: null },
                { source: 'computed', key: 'area', distinct: 1, values: [{ value: 'content', documents: 3 }] }
            ]);
        });

        it('counts only the documents of knowledge bases the caller reads', async () => {
            expect.assertions(2);

            const configService = PlatformTest.get<ConfigService>(ConfigService);
            const { config } = configService;
            const [development] = config.knowledgeBases;

            vi.spyOn(configService, 'config', 'get').mockReturnValue({
                ...config,
                knowledgeBases: [development, { ...development, id: 'other', roles: { READER: ['x'], EDITOR: ['x'], ADMIN: ['x'] } }]
            });
            await PlatformTest.get<PostgresService>(PostgresService).query(
                `INSERT INTO knowledge_bases (id, source, ts_config) VALUES ('other', 'GIT', 'english') ON CONFLICT DO NOTHING`
            );
            await seed('other', 'content/d.md', { type: 'secret' });

            const response = await facets({});

            expect(response.status).toBe(200);
            expect(JSON.stringify(response.body)).not.toContain('secret');
        });

        it('answers 404 for an unknown or unreadable knowledge base, 403 without the reader level, 401 without a token', async () => {
            expect.assertions(4);

            expect((await facets({ kb: 'nobody' })).status).toBe(404);
            expect((await facets({ kb: 'development' }, await TestTokens.noRole())).status).toBe(404);
            expect((await facets({}, await TestTokens.noRole())).status).toBe(403);
            expect((await request.get('/documents/facets')).status).toBe(401);
        });
    });

    describe('PUT and DELETE /documents', () => {
        /** Nested under the content root: no folder name is special. */
        const ID = 'content/users/jdoe/a/b.md';
        const SPEC = '---\nstatus: draft\nrepos: [homelab-apps]\ncreated: 2026-10-20\n---\n\n# Writing to the knowledge base\n\nText.\n';

        let server: WritableServer;

        /** The document a refusal carries, as the source holds it now. */
        const current = (response: SuperTest.Response): { content: string; version: string } | null => response.body.data.current;

        const put = async (body: object, token?: string): Promise<SuperTest.Response> => server.request
            .put('/documents')
            .set('Authorization', `Bearer ${token ?? await TestTokens.service(API_ROLES.READER, API_ROLES.EDITOR)}`)
            .set('On-Behalf-Of', 'akadmin')
            .send({ kb: 'development', id: ID, ...body });

        const remove = async (body: object, token?: string): Promise<SuperTest.Response> => server.request
            .delete('/documents')
            .set('Authorization', `Bearer ${token ?? await TestTokens.service(API_ROLES.READER, API_ROLES.EDITOR)}`)
            .set('On-Behalf-Of', 'akadmin')
            .send({ kb: 'development', id: ID, reason: 'Merged into another spec.', ...body });

        beforeEach(async () => {
            server = await TestServers.writable();
        });
        afterEach(PlatformTest.reset);

        it('creates a nested document without a version, and the version it answers makes the next rewrite succeed', async () => {
            expect.assertions(6);

            const created = await put({ content: SPEC, message: 'First draft.' });
            const rewritten = await put({ content: `${SPEC}More.\n`, version: created.body.version });

            expect(created.status).toBe(200);
            expect(created.body).toEqual({ id: ID, version: FakeGitHubEndpoint.blobSha(SPEC), commit: server.github.commits[0].sha });
            expect(rewritten.status).toBe(200);
            expect(server.github.files.get(ID)).toBe(`${SPEC}More.\n`);
            expect(server.github.commits[0].message).toBe('kb: Writing to the knowledge base\n\nFirst draft.\n\nOn-behalf-of: akadmin\nVia: knowledge-base MCP');
            expect(server.trigger).toHaveBeenCalledTimes(2);
        });

        it('answers 400 listing each finding to a write that breaks the KB\'s frontmatter schemas, and commits nothing', async () => {
            expect.assertions(4);

            server.github.seed('.ok/config.yml', [
                'contentRules:',
                '  frontmatter:',
                '    enabled: true',
                '    schemas:',
                '      - file: .ok/schemas/spec.schema.json',
                '        appliesTo: "users/**"'
            ].join('\n'));
            server.github.seed('.ok/schemas/spec.schema.json', '{ "type": "object", "required": ["type"], "properties": { "status": { "enum": ["stable"] } } }');

            const response = await put({ content: SPEC });

            expect(response.status).toBe(400);
            expect(response.body).toMatchObject({
                name: 'BAD_REQUEST',
                message: expect.stringContaining(`${ID} breaks the knowledge base's frontmatter rules: `),
                errors: [
                    { name: 'RULES_FINDING', file: '.ok/schemas/spec.schema.json', path: 'type', message: 'must have required property \'type\'' },
                    { name: 'RULES_FINDING', file: '.ok/schemas/spec.schema.json', path: 'status', message: expect.any(String) }
                ]
            });
            expect(server.github.commits).toEqual([]);
            expect((await put({ content: SPEC.replace('status: draft', 'type: spec\nstatus: stable') })).status).toBe(200);
        });

        it('answers 400 to a document that takes too long to process, and commits nothing', async () => {
            expect.assertions(4);

            const configService = PlatformTest.get<ConfigService>(ConfigService);
            const { config } = configService;

            // Its process runs already, so that only the document's own time counts.
            expect((await put({ content: SPEC })).status).toBe(200);
            vi.spyOn(configService, 'config', 'get').mockReturnValue({ ...config, parser: { ...config.parser, timeoutMs: 100 } });

            const response = await put({ id: 'content/long.md', content: TestFakes.longDocument(1500) });

            expect(response.status).toBe(400);
            expect(response.body.message).toBe('Refused: content/long.md takes longer than 0.1 s to process. Nothing was written. Shorten or simplify it, or split it.');
            expect(server.github.commits).toHaveLength(1);
        });

        it('answers 409 with the document as it is now when the version is stale, and starts no run', async () => {
            expect.assertions(4);

            const stale = server.github.seed(ID, SPEC);
            const theirs = `${SPEC}Someone else's edit.\n`;

            server.github.files.set(ID, theirs);

            const response = await put({ content: `${SPEC}Mine.\n`, version: stale });

            expect(response.status).toBe(409);
            expect(response.body).toEqual({
                name: 'CONFLICT',
                message: `${ID} has changed since version ${stale}. Apply your change to the current document and write it with its version.`,
                status: 409,
                errors: [],
                data: { current: { content: theirs, version: FakeGitHubEndpoint.blobSha(theirs) } }
            });
            expect(server.github.files.get(ID)).toBe(theirs);
            expect(server.trigger).not.toHaveBeenCalled();
        });

        it.each(['put', 'delete'])('declares the document of a 409 in the OpenAPI of %s', (method) => {
            const { paths, components } = getSpec(DocumentsController) as unknown as {
                paths: Record<string, Record<string, { responses: Record<string, { content: Record<string, { schema: object }> }> }>>;
                components: { schemas: Record<string, object> };
            };

            expect(paths['/documents'][method].responses['409'].content['application/json'].schema).toEqual({ $ref: '#/components/schemas/DocumentConflict' });
            expect(components.schemas).toMatchObject({
                DocumentConflict: { properties: { data: { $ref: '#/components/schemas/DocumentConflictData' } }, required: expect.arrayContaining(['data']) },
                DocumentConflictData: {
                    properties: { current: { allOf: [{ $ref: '#/components/schemas/CurrentDocument' }], nullable: true } },
                    required: ['current']
                },
                CurrentDocument: { properties: { content: { type: 'string' }, version: { type: 'string' } }, required: ['content', 'version'] }
            });
        });

        it('tries once more when the branch moved under the write but the file is still the caller\'s version', async () => {
            expect.assertions(3);

            const version = server.github.seed(ID, SPEC);

            server.github.interfere = 1;

            const response = await put({ content: `${SPEC}Mine.\n`, version });

            expect(response.status).toBe(200);
            expect(server.github.files.get(ID)).toBe(`${SPEC}Mine.\n`);
            expect(server.github.commits).toHaveLength(1);
        });

        it('gives up after one retry, answering 409 with the document', async () => {
            expect.assertions(2);

            const version = server.github.seed(ID, SPEC);

            server.github.interfere = 2;

            const response = await put({ content: `${SPEC}Mine.\n`, version });

            expect(response.status).toBe(409);
            expect(current(response)).toMatchObject({ content: SPEC, version });
        });

        it('answers 409 with the existing document to a create of a document that exists', async () => {
            expect.assertions(2);

            const version = server.github.seed(ID, SPEC);
            const response = await put({ content: `${SPEC}Mine.\n` });

            expect(response.status).toBe(409);
            expect(current(response)).toMatchObject({ content: SPEC, version });
        });

        it('answers 409 without a current document when a create is refused twice though nothing exists', async () => {
            expect.assertions(2);

            server.github.interfere = 2;

            const response = await put({ content: SPEC });

            expect(response.status).toBe(409);
            expect(current(response)).toBeNull();
        });

        it('answers 404 to a rewrite or delete of a document that is gone', async () => {
            expect.assertions(2);

            const version = FakeGitHubEndpoint.blobSha(SPEC);

            expect((await put({ content: SPEC, version })).status).toBe(404);
            expect((await remove({ version })).status).toBe(404);
        });

        it('answers 500, not the status of GitHub, when GitHub refuses the credentials of the API', async () => {
            expect.assertions(2);

            const denied = new RequestError('Bad credentials', 401, { request: { method: 'PUT', url: 'https://api.github.test/contents', headers: {} } });

            vi.spyOn(server.github, 'putContent').mockRejectedValue(denied);

            const response = await put({ content: SPEC });

            expect(response.status).toBe(500);
            expect(response.body).toStrictEqual({ name: 'INTERNAL_SERVER_ERROR', message: 'Internal Server Error', status: 500, errors: [] });
        });

        it('answers 503 to a write or delete in a knowledge base without a valid id in kb.yaml, and commits nothing', async () => {
            expect.assertions(3);

            const version = server.github.seed(ID, SPEC);

            server.github.seed('kb.yaml', 'id: Not Valid\n');

            expect((await put({ content: SPEC, version })).status).toBe(503);
            expect((await remove({ version })).status).toBe(503);
            expect(server.github.commits).toEqual([]);
        });

        it('runs writes one at a time', async () => {
            expect.assertions(2);

            const responses = await Promise.all([
                put({ content: SPEC, id: 'content/one.md' }),
                put({ content: SPEC, id: 'content/two/spec.md' }),
                put({ content: SPEC, id: 'content/three/a/plan.md' })
            ]);

            expect(responses.map((response) => response.status)).toEqual([200, 200, 200]);
            expect(server.github.maxInFlight).toBe(1);
        });

        it.each([
            ['a path outside the content root', { id: 'work/2026-10-20-x/spec.md' }, 'must start with content/'],
            ['a path under the mirror root', { id: 'mirror/homelab/docs/a.md' }, 'mirror/ is generated'],
            ['a path with ..', { id: 'content/../README.md' }, 'no . or .. segment'],
            ['a path not ending in .md', { id: 'content/a.txt' }, 'must end in .md'],
            ['frontmatter that does not parse', { content: '---\nrepos: [open\n---\n# T\n' }, 'not a YAML mapping'],
            ['frontmatter that repeats a key', { content: '---\ntype: a\ntype: b\n---\n# T\n' }, 'Map keys must be unique'],
            ['a secret in the document', { content: `${SPEC}\n${['-----BEGIN RSA', 'PRIVATE KEY-----'].join(' ')}\n` }, 'holds a private key'],
            ['a secret in the message', { content: SPEC, message: `password: ${['hunter', '2hunter2'].join('')}` }, 'holds a secret with its value']
        ])('refuses %s with 400, and commits nothing', async (_case, body, message) => {
            expect.assertions(3);

            const response = await put({ content: SPEC, ...body });

            expect(response.status).toBe(400);
            expect(response.body.message).toContain(message);
            expect(server.github.commits).toEqual([]);
        });

        it('deletes a document at its version, the reason in the commit', async () => {
            expect.assertions(4);

            const version = server.github.seed(ID, SPEC);
            const response = await remove({ version });

            expect(response.status).toBe(200);
            expect(response.body).toEqual({ id: ID, commit: server.github.commits[0].sha });
            expect(server.github.files.has(ID)).toBe(false);
            expect(server.github.commits[0].message).toBe(
                `kb: delete ${ID}\n\nOn-behalf-of: akadmin\nVia: knowledge-base MCP\nReason: Merged into another spec.`
            );
        });

        it('answers 409 with the current document to a delete at a stale version', async () => {
            expect.assertions(3);

            const note = 'content/notes/2026-10-20-mistake.md';
            const stale = server.github.seed(note, '# Old\n');

            server.github.files.set(note, '# New\n');

            const refused = await remove({ id: note, version: stale });
            const deleted = await remove({ id: note, version: current(refused)!.version });

            expect(refused.status).toBe(409);
            expect(current(refused)!.content).toBe('# New\n');
            expect(deleted.status).toBe(200);
        });

        it.each([
            ['under the mirror root', 'mirror/homelab/docs/a.md', 'mirror/ is generated'],
            ['outside the content root', 'README.md', 'must start with content/']
        ])('refuses to delete %s', async (_case, id, message) => {
            expect.assertions(3);

            server.github.seed(id, '# A\n');

            const response = await remove({ id, version: FakeGitHubEndpoint.blobSha('# A\n') });

            expect(response.status).toBe(400);
            expect(response.body.message).toContain(message);
            expect(server.github.files.has(id)).toBe(true);
        });

        it('is refused to a reader: writing needs the knowledge base\'s EDITOR level', async () => {
            expect.assertions(3);

            const version = server.github.seed(ID, SPEC);
            const token = await TestTokens.service(API_ROLES.READER);

            expect((await put({ content: SPEC, version }, token)).status).toBe(403);
            expect((await remove({ version }, token)).status).toBe(403);
            expect(server.github.commits).toEqual([]);
        });

        it('writes and deletes under the contentRoot kb.yaml declares, not the configured one', async () => {
            expect.assertions(7);

            server.github.seed('kb.yaml', 'id: development\nlayout: OKF\ncontentRoot: docs/\n');

            const written = await put({ id: 'docs/a.md', content: SPEC });
            const refused = await put({ content: SPEC });
            const refusedDelete = await remove({ version: server.github.seed(ID, SPEC) });
            const deleted = await remove({ id: 'docs/a.md', version: written.body.version });

            expect(written.status).toBe(200);
            expect(refused.status).toBe(400);
            expect(refused.body.message).toContain('must start with docs/');
            expect(refusedDelete.status).toBe(400);
            expect(refusedDelete.body.message).toContain('must start with docs/');
            expect(deleted.status).toBe(200);
            expect(server.github.files.has('docs/a.md')).toBe(false);
        });

        it('lets a caller holding only this knowledge base\'s editor role write and delete', async () => {
            expect.assertions(3);

            const token = await TestTokens.service(DEVELOPMENT_ROLES.EDITOR);
            const written = await put({ content: SPEC }, token);

            expect(written.status).toBe(200);
            expect((await remove({ version: server.github.seed(ID, SPEC) }, token)).status).toBe(200);
            expect(server.github.commits).toHaveLength(2);
        });

        it('refuses this knowledge base\'s reader and admin roles: each level is checked on its own', async () => {
            expect.assertions(3);

            const version = server.github.seed(ID, SPEC);

            expect((await put({ content: SPEC, version }, await TestTokens.service(DEVELOPMENT_ROLES.READER))).status).toBe(403);
            expect((await remove({ version }, await TestTokens.service(DEVELOPMENT_ROLES.ADMIN))).status).toBe(403);
            expect(server.github.commits).toEqual([]);
        });

        it('writes and deletes for the person whose token it is, who sends no On-Behalf-Of', async () => {
            expect.assertions(4);

            const authorization = `Bearer ${await TestTokens.editor('jdoe')}`;
            const written = await server.request.put('/documents').set('Authorization', authorization)
                .send({ kb: 'development', id: ID, content: SPEC });
            const deleted = await server.request.delete('/documents').set('Authorization', authorization)
                .send({ kb: 'development', id: ID, version: written.body.version, reason: 'Merged into another spec.' });

            expect(written.status).toBe(200);
            expect(server.github.commits[0].message).toContain('On-behalf-of: jdoe');
            expect(deleted.status).toBe(200);
            expect(server.github.commits[1].message).toContain('On-behalf-of: jdoe');
        });

        it('answers 403 to a person who names somebody else, and commits nothing', async () => {
            expect.assertions(4);

            const version = server.github.seed(ID, SPEC);
            const token = await TestTokens.editor('jdoe');
            const written = await put({ content: `${SPEC}More.\n`, version }, token);

            expect(written.status).toBe(403);
            expect(written.body.message).toContain('On-Behalf-Of');
            expect((await remove({ version }, token)).status).toBe(403);
            expect(server.github.commits).toEqual([]);
        });

        it('answers 400 to a service that names nobody', async () => {
            expect.assertions(2);

            const response = await server.request.put('/documents')
                .set('Authorization', `Bearer ${await TestTokens.service(API_ROLES.READER, API_ROLES.EDITOR)}`)
                .send({ kb: 'development', id: ID, content: SPEC });

            expect(response.status).toBe(400);
            expect(server.github.commits).toEqual([]);
        });

        it('answers 404 for a knowledge base the caller cannot read', async () => {
            expect.assertions(1);

            expect((await put({ content: SPEC, kb: 'home' })).status).toBe(404);
        });
    });

    describe('on a source that cannot be written', () => {
        let request: SuperTest.Agent;

        beforeEach(async () => {
            ({ request } = await TestServers.indexed());
        });
        afterEach(PlatformTest.reset);
        afterEach(() => vi.restoreAllMocks());

        it('answers 501 to a write', async () => {
            expect.assertions(2);

            const response = await request
                .put('/documents')
                .set('Authorization', `Bearer ${await TestTokens.service(API_ROLES.READER, API_ROLES.EDITOR)}`)
                .set('On-Behalf-Of', 'akadmin')
                .send({ kb: 'development', id: 'content/x.md', content: '---\nstatus: draft\nrepos: []\ncreated: 2026-10-20\n---\n# X\n' });

            expect(response.status).toBe(501);
            expect(response.body.message).toBe('Knowledge base development has a GIT source, which cannot be written.');
        });
    });
});
