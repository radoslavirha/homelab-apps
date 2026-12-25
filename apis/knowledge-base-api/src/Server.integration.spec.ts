import { CircuitState, HealthCheckService } from '@radoslavirha/tsed-health';
import { HttpProviderService } from '@radoslavirha/tsed-http-provider';
import { PlatformTest } from '@tsed/platform-http/testing';
import SuperTest from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OllamaEndpoint } from './endpoints/ollama/OllamaEndpoint.js';
import { ExternalApi } from './models/config/ExternalApi.enum.js';
import { Server } from './Server.js';
import { ConfigService } from './services/ConfigService.js';
import { IndexingLoopService } from './services/IndexingLoopService.js';
import { ParserProcessService } from './services/ParserProcessService.js';
import { PostgresService } from './storage/postgres/PostgresService.js';
import { LocalApiKeyAuth } from './test/LocalApiKeyAuth.js';
import { API_ROLES } from './test/roles.js';
import { TestFakes } from './test/TestFakes.js';
import { TestServers, type WritableServer } from './test/TestServers.js';
import { FakeOllamaEndpoint } from './test/FakeOllamaEndpoint.js';
import { UNAUTHENTICATED_SUBJECT, UNAUTHENTICATED_SUBJECT_HEADER, UnauthenticatedAuth } from './test/UnauthenticatedAuth.js';

const DOCUMENT = {
    kb: 'development',
    id: 'content/decisions/write-without-an-idp.md',
    content: '---\ntype: decision\n---\n\n# Developers write without an IdP\n\nThe IDP entry is unauthenticated.\n'
};

describe('Server', () => {
    let request: SuperTest.Agent;

    beforeEach(PlatformTest.bootstrap(Server, { imports: [{ token: OllamaEndpoint, use: new FakeOllamaEndpoint() }] }));
    beforeEach(() => {
        request = SuperTest.agent(PlatformTest.callback());
    });
    afterEach(PlatformTest.reset);
    afterEach(vi.restoreAllMocks);

    it('answers 404 for an unknown route', async () => {
        expect.assertions(1);

        expect((await request.get('/rest')).status).toBe(404);
    });

    describe('health', () => {
        it('registers exactly the expected checks, and only the database as critical', () => {
            const checks = PlatformTest.get<HealthCheckService>(HealthCheckService).checks();

            expect(checks.map((check) => [check.name, check.critical])).toEqual([
                ['postgres', true],
                ['upstream-apis', false]
            ]);
        });

        it('is ready with a reachable database', async () => {
            expect.assertions(2);

            const response = await request.get('/health');

            expect(response.status).toBe(200);

            expect(response.body).toEqual({ status: 'pass', checks: { 'postgres': { status: 'pass' }, 'upstream-apis': { status: 'pass' } } });
        });

        it('stays ready, and warns, while the Ollama circuit is open — search still answers from full-text', async () => {
            expect.assertions(3);

            const http = PlatformTest.get<HttpProviderService<ExternalApi>>(HttpProviderService);

            vi.spyOn(http, 'breakers').mockReturnValue(new Map([[ExternalApi.Ollama, { state: CircuitState.Open }]]));

            expect((await request.get('/health/ready')).status).toBe(200);

            const response = await request.get('/health');

            expect(response.status).toBe(200);

            expect(response.body.checks['upstream-apis']).toEqual({ status: 'warn', detail: 'degraded: OLLAMA' });
        });

        it('warns while only the token circuit of an upstream is open', async () => {
            expect.assertions(1);

            const http = PlatformTest.get<HttpProviderService<ExternalApi>>(HttpProviderService);

            vi.spyOn(http, 'authBreakers').mockReturnValue(new Map([[ExternalApi.Ollama, { state: CircuitState.Open }]]));

            expect((await request.get('/health')).body.checks['upstream-apis']).toEqual({ status: 'warn', detail: 'degraded: OLLAMA' });
        });

        it('fails readiness, without saying why in detail, when the database is gone', async () => {
            expect.assertions(2);

            const postgres = PlatformTest.get<PostgresService>(PostgresService);

            await postgres.$onDestroy();

            const response = await request.get('/health/ready');

            expect(response.status).toBe(503);

            expect(response.body).toEqual({ status: 'fail' });
        });
    });

    describe('schema', () => {
        it('creates the tables and one HNSW index per configured model', async () => {
            expect.assertions(4);

            const postgres = PlatformTest.get<PostgresService>(PostgresService);
            const tables = await postgres.query<{ tablename: string }>(
                "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY tablename"
            );
            const indexes = await postgres.query<{ indexdef: string }>(
                "SELECT indexdef FROM pg_indexes WHERE tablename = 'embeddings' AND indexdef LIKE '%hnsw%'"
            );

            expect(tables.rows.map((row) => row.tablename)).toEqual(['chunks', 'document_links', 'documents', 'embeddings', 'knowledge_bases', 'pgmigrations']);
            expect(indexes.rows).toHaveLength(1);
            expect(indexes.rows[0].indexdef).toContain("WHERE (model = 'test-embed:v1'::text)");
            expect(indexes.rows[0].indexdef).toContain('vector(4)');
        });

        it('writes a row for every configured knowledge base', async () => {
            expect.assertions(1);

            const { rows } = await PlatformTest.get<PostgresService>(PostgresService)
                .query<{ id: string; source: string; ts_config: string }>('SELECT id, source, ts_config::text FROM knowledge_bases');

            expect(rows).toEqual([{ id: 'development', source: 'GIT', ts_config: 'english' }]);
        });
    });
});

describe('Server — under an unauthenticated IDP entry', () => {
    let server: WritableServer;

    afterEach(PlatformTest.reset);

    describe('granting reader, editor and admin', () => {
        beforeEach(async () => {
            server = await TestServers.writable([UnauthenticatedAuth.provider([API_ROLES.READER, API_ROLES.EDITOR, API_ROLES.ADMIN])]);
        });

        it('answers GET /search and GET /status with no Authorization header', async () => {
            expect.assertions(3);

            const search = await server.request.get('/search').query({ q: 'anything' });
            const status = await server.request.get('/status');

            expect(search.status).toBe(200);
            expect(status.status).toBe(200);
            // The KB's role mapping is checked against the configured roles.
            expect(status.body.knowledgeBases.map((kb: { id: string }) => kb.id)).toEqual(['development']);
        });

        it('ignores an Authorization header rather than refusing it', async () => {
            expect.assertions(1);

            expect((await server.request.get('/status').set('Authorization', 'Bearer not-a-jwt')).status).toBe(200);
        });

        it('writes for the On-Behalf-Of the caller sends, as the MCP does', async () => {
            expect.assertions(2);

            const response = await server.request.put('/documents').set('On-Behalf-Of', 'akadmin').send(DOCUMENT);

            expect(response.status).toBe(200);
            expect(server.github.commits[0].message).toContain('On-behalf-of: akadmin');
        });

        it('writes for the caller\'s own subject when On-Behalf-Of is absent', async () => {
            expect.assertions(2);

            const response = await server.request.put('/documents').send(DOCUMENT);

            expect(response.status).toBe(200);
            expect(server.github.commits[0].message).toContain(`On-behalf-of: ${UNAUTHENTICATED_SUBJECT}`);
        });

        it('takes the subject from the unverified label header when one is sent', async () => {
            expect.assertions(2);

            const response = await server.request.delete('/documents')
                .set(UNAUTHENTICATED_SUBJECT_HEADER, 'jane.doe')
                .send({ kb: 'development', id: 'content/old.md', version: server.github.seed('content/old.md', '# Old\n'), reason: 'Superseded.' });

            expect(response.status).toBe(200);
            expect(server.github.commits[0].message).toContain('On-behalf-of: jane.doe');
        });

        it('still refuses a malformed On-Behalf-Of rather than falling back', async () => {
            expect.assertions(2);

            expect((await server.request.put('/documents').set('On-Behalf-Of', 'a b').send(DOCUMENT)).status).toBe(400);
            expect(server.github.commits).toEqual([]);
        });

        it('starts POST /reindex: admin is one of the configured roles', async () => {
            expect.assertions(1);

            expect((await server.request.post('/reindex')).status).toBe(202);
        });
    });

    describe('granting reader and editor, not admin', () => {
        beforeEach(async () => {
            server = await TestServers.writable([UnauthenticatedAuth.provider([API_ROLES.READER, API_ROLES.EDITOR])]);
        });

        it('answers 403 on POST /reindex and starts nothing, while reads still work', async () => {
            expect.assertions(3);

            expect((await server.request.post('/reindex')).status).toBe(403);
            expect(server.trigger).not.toHaveBeenCalled();
            expect((await server.request.get('/status')).status).toBe(200);
        });
    });

    describe('granting reader only', () => {
        beforeEach(async () => {
            server = await TestServers.writable([UnauthenticatedAuth.provider([API_ROLES.READER])]);
        });

        it('answers 403 on a write and commits nothing', async () => {
            expect.assertions(2);

            expect((await server.request.put('/documents').send(DOCUMENT)).status).toBe(403);
            expect(server.github.commits).toEqual([]);
        });
    });
});

describe('Server — under a local-api-key IDP entry', () => {
    let server: WritableServer;

    beforeEach(async () => {
        server = await TestServers.writable([LocalApiKeyAuth.provider({
            'kb-reader': [API_ROLES.READER],
            'jdoe': [API_ROLES.READER, API_ROLES.EDITOR],
            'kb-admin': [API_ROLES.ADMIN],
            'nobody': []
        })]);
    });
    afterEach(PlatformTest.reset);

    it('answers 401 with no key, a key nobody has, or a non-bearer scheme', async () => {
        expect.assertions(4);

        expect((await server.request.get('/status')).status).toBe(401);
        expect((await server.request.get('/status').set('Authorization', LocalApiKeyAuth.bearer('stranger'))).status).toBe(401);
        expect((await server.request.get('/status').set('Authorization', 'Basic dXNlcjpwYXNz')).status).toBe(401);
        expect((await server.request.put('/documents').set('On-Behalf-Of', 'akadmin').send(DOCUMENT)).status).toBe(401);
    });

    it('answers 403 to a user holding no role', async () => {
        expect.assertions(1);

        expect((await server.request.get('/status').set('Authorization', LocalApiKeyAuth.bearer('nobody'))).status).toBe(403);
    });

    it('lets a reader read, and neither write nor reindex', async () => {
        expect.assertions(4);

        const authorization = LocalApiKeyAuth.bearer('kb-reader');

        expect((await server.request.get('/status').set('Authorization', authorization)).status).toBe(200);
        expect((await server.request.put('/documents').set('Authorization', authorization).send(DOCUMENT)).status).toBe(403);
        expect((await server.request.post('/reindex').set('Authorization', authorization)).status).toBe(403);
        expect(server.github.commits).toEqual([]);
    });

    it('lets an admin reindex, and not read', async () => {
        expect.assertions(2);

        const authorization = LocalApiKeyAuth.bearer('kb-admin');

        expect((await server.request.post('/reindex').set('Authorization', authorization)).status).toBe(202);
        expect((await server.request.get('/status').set('Authorization', authorization)).status).toBe(403);
    });

    it('writes for the user the key belongs to when On-Behalf-Of is absent, and not above its level', async () => {
        expect.assertions(3);

        const authorization = LocalApiKeyAuth.bearer('jdoe');
        const response = await server.request.put('/documents').set('Authorization', authorization).send(DOCUMENT);

        expect(response.status).toBe(200);
        expect(server.github.commits[0].message).toContain('On-behalf-of: jdoe');
        expect((await server.request.post('/reindex').set('Authorization', authorization)).status).toBe(403);
    });

    it('writes for the On-Behalf-Of the caller sends, as the MCP does', async () => {
        expect.assertions(2);

        const response = await server.request.put('/documents')
            .set('Authorization', LocalApiKeyAuth.bearer('jdoe'))
            .set('On-Behalf-Of', 'akadmin')
            .send(DOCUMENT);

        expect(response.status).toBe(200);
        expect(server.github.commits[0].message).toContain('On-behalf-of: akadmin');
    });
});

describe('Server while a document is parsed', () => {
    afterEach(PlatformTest.reset);
    afterEach(vi.restoreAllMocks);

    it('answers other requests', async () => {
        expect.assertions(3);

        const { request, sources } = await TestServers.indexed();
        const configService = PlatformTest.get<ConfigService>(ConfigService);
        const { config } = configService;

        vi.spyOn(configService, 'config', 'get').mockReturnValue({ ...config, parser: { ...config.parser, timeoutMs: 2_000, maxHeapMb: 512 } });
        sources.adapter.next = { upserts: [TestFakes.sourceDocument('content/long.md', TestFakes.longDocument(20_000))], deletes: [], cursor: 'c2', complete: false };

        // Asked while the document is still being parsed.
        const parse = vi.spyOn(PlatformTest.get<ParserProcessService>(ParserProcessService), 'parse');
        let finished = false;
        const run = PlatformTest.get<IndexingLoopService>(IndexingLoopService)
            .run({ knowledgeBases: ['development'], full: false, manual: true })
            .finally(() => {
                finished = true;
            });

        await vi.waitFor(() => {
            if (parse.mock.calls.length === 0) {
                throw new Error('The run has not reached the document yet.');
            }
        });

        expect((await request.get('/health/live')).status).toBe(200);
        expect((await request.get('/health/ready')).status).toBe(200);
        expect(finished).toBe(false);

        await run;
    });
});
