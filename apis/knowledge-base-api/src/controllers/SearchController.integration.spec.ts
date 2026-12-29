import { TestTokenMinter } from '@radoslavirha/tsed-auth/testing';
import { Logger } from '@radoslavirha/tsed-logger';
import { CommonUtils } from '@radoslavirha/utils';
import { PlatformTest } from '@tsed/platform-http/testing';
import type SuperTest from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import { ConfigService } from '../services/ConfigService.js';
import type { FakeSourceAdapterFactory } from '../test/FakeSourceAdapterFactory.js';
import { API_ROLES } from '../test/roles.js';
import { SearchMode } from '../models/SearchMode.enum.js';
import { TestServers } from '../test/TestServers.js';
import type { FakeOllamaEndpoint } from '../test/FakeOllamaEndpoint.js';
import { TestTokens } from '../test/TestTokens.js';
import { DEVELOPMENT_ROLES } from '../test/roles.js';

interface Result {
    externalId: string;
    anchor: string;
    snippet: string;
    heading: string;
    metadata: Record<string, unknown>;
}

describe('SearchController (integration)', () => {
    let request: SuperTest.Agent;
    let ollama: FakeOllamaEndpoint;
    let sources: FakeSourceAdapterFactory;

    /** Resolves to the response — awaiting a supertest request is what sends it. */
    const search = async (query: Record<string, string | number>, token?: string): Promise<SuperTest.Response> =>
        request.get('/search').query(query).set('Authorization', `Bearer ${token ?? await TestTokens.reader()}`);
    const ids = (body: { results: Result[] }): string[] => body.results.map((result) => result.externalId);

    beforeEach(async () => {
        ({ request, ollama, sources } = await TestServers.indexed());
    });
    afterEach(PlatformTest.reset);

    describe('auth', () => {
        it('refuses a request without a credential', async () => {
            expect.assertions(1);

            expect((await request.get('/search').query({ q: 'pods' })).status).toBe(401);
        });

        it('refuses a valid token without the reader role with 403, not 401', async () => {
            expect.assertions(1);

            expect((await search({ q: 'pods' }, await TestTokens.noRole())).status).toBe(403);
        });

        it('serves a caller holding only the knowledge base\'s own reader role', async () => {
            expect.assertions(1);

            expect((await search({ q: 'pods' }, await TestTokens.with(DEVELOPMENT_ROLES.READER))).status).toBe(200);
        });

        it('refuses an admin token that lacks the READER level: levels are checked on their own', async () => {
            expect.assertions(1);

            expect((await search({ q: 'pods' }, await TestTokenMinter.mint({ claims: { roles: [API_ROLES.ADMIN] } }))).status).toBe(403);
        });

        it('refuses a forged, foreign, expired or non-bearer credential with 401, saying nothing about why', async () => {
            const credentials = await TestTokens.refusedCredentials();

            expect.assertions(credentials.length * 2);

            for (const [reason, authorization] of credentials) {
                const response = await request.get('/search').query({ q: 'pods' }).set('Authorization', authorization);

                expect(response.status, reason).toBe(401);
                expect(JSON.stringify(response.body), reason).not.toContain(TestTokens.FOREIGN_AUDIENCE);
            }
        });
    });

    describe('vector (the default)', () => {
        it('ranks the section that answers the question first, with its anchor, snippet and metadata', async () => {
            expect.assertions(6);

            const response = await search({ q: 'Why does a pod keep the old environment after a ConfigMap edit?' });

            expect(response.status).toBe(200);

            expect(response.body.mode).toBe(SearchMode.Vector);
            expect(response.body.models).toEqual(['test-embed:v1']);
            expect(response.body.results[0]).toMatchObject({
                kb: 'development',
                externalId: 'content/notes/configmap-env-restart.md',
                anchor: 'content/notes/configmap-env-restart.md#fact',
                title: 'ConfigMap envFrom changes don\'t restart pods',
                heading: 'Fact',
                date: '2026-01-01',
                metadata: { type: 'gotcha', repos: ['homelab'] },
                computed: { area: 'notes' }
            });
            expect(response.body.results[0].snippet).toContain('**');
            expect(response.body.results[0].score).toBeGreaterThan(0);
        });

        it('finds by meaning a section that shares no word with the question', async () => {
            expect.assertions(2);

            // "env" stems to nothing in the corpus; only the vector leg can match it.
            const response = await search({ q: 'env' });

            expect(response.status).toBe(200);

            expect(ids(response.body)[0]).toBe('content/notes/configmap-env-restart.md');
        });

        it('sends the question through the model\'s query template', async () => {
            expect.assertions(2);

            expect((await search({ q: 'traefik probes' })).status).toBe(200);

            expect(ollama.requests.at(-1)?.input).toEqual(['task: search result | query: traefik probes']);
        });
    });

    describe('hybrid', () => {
        it('fuses the full-text leg in when it is weighted for the request', async () => {
            expect.assertions(3);

            const response = await search({ q: 'Why does a pod keep the old environment after a ConfigMap edit?', fullTextWeight: 1 });

            expect(response.status).toBe(200);
            expect(response.body.mode).toBe(SearchMode.Hybrid);
            expect(ids(response.body)[0]).toBe('content/notes/configmap-env-restart.md');
        });

        it('answers from full-text alone when the vector leg is weighted out', async () => {
            expect.assertions(2);

            const response = await search({ q: 'traefik probes', vectorWeight: 0, fullTextWeight: 1 });

            expect(response.body.mode).toBe(SearchMode.FullText);
            expect(ids(response.body)[0]).toBe('content/notes/traefik-probe-port.md');
        });
    });

    describe('when the embedder is down', () => {
        it('answers from full-text and says so', async () => {
            expect.assertions(4);

            ollama.failing = true;

            const response = await search({ q: 'Why does a pod keep the old environment after a ConfigMap edit?' });

            expect(response.status).toBe(200);

            expect(response.body.mode).toBe(SearchMode.FullText);
            expect(response.body.models).toEqual([]);
            expect(ids(response.body)[0]).toBe('content/notes/configmap-env-restart.md');
        });
    });

    describe('ranking', () => {
        it('ranks a deprecated spec and a superseded note last, but still returns them and not their replacement', async () => {
            expect.assertions(4);

            const response = await search({ q: 'Where do Longhorn backups go? dumps' });

            expect(response.status).toBe(200);
            const found = ids(response.body);
            const demoted = ['content/specs/volume-backup-target.md', 'content/notes/backups-to-r2.md'];

            expect(found).toEqual(expect.arrayContaining(demoted));
            expect(found.slice(-2).sort()).toEqual([...demoted].sort());
            expect(found.slice(0, -2)).toContain('content/notes/backups-are-dumps.md');
        });

        it('returns at most limit results', async () => {
            expect.assertions(2);

            const response = await search({ q: 'backup', limit: 1 });

            expect(response.status).toBe(200);

            expect(response.body.results).toHaveLength(1);
        });
    });

    describe('filters', () => {
        it('narrows by a scalar metadata field', async () => {
            expect.assertions(3);

            const response = await search({ q: 'backup longhorn', filter: 'area:specs' });

            expect(response.status).toBe(200);

            expect(ids(response.body).every((id) => id.startsWith('content/specs/'))).toBe(true);
            expect(response.body.results.length).toBeGreaterThan(0);
        });

        it('matches a value inside an array field', async () => {
            expect.assertions(2);

            const response = await search({ q: 'apps', filter: 'repos:homelab-apps' });

            expect(response.status).toBe(200);

            expect(ids(response.body)).toEqual(['mirror/homelab-apps/README.md']);
        });

        it('rejects a malformed filter', async () => {
            expect.assertions(1);

            expect((await search({ q: 'x', filter: 'area' })).status).toBe(400);
        });
    });

    describe('knowledge bases', () => {
        it('answers 404 for a knowledge base the caller cannot read, the same as for one that does not exist', async () => {
            expect.assertions(1);

            expect((await search({ q: 'pods', kb: 'home' })).status).toBe(404);
        });

        it('searches a named, readable knowledge base', async () => {
            expect.assertions(1);

            expect((await search({ q: 'pods', kb: 'development' })).status).toBe(200);
        });
    });

    describe('a knowledge base without a valid id in kb.yaml', () => {
        afterEach(() => vi.restoreAllMocks());

        it('answers 503 when it is named', async () => {
            expect.assertions(2);

            sources.adapter.kbYaml = null;

            const response = await search({ q: 'pods', kb: 'development' });

            expect(response.status).toBe(503);
            expect(response.body.message).toBe('Knowledge base development is not served: no valid id in kb.yaml at its source root.');
        });

        it('is left out when none is named', async () => {
            expect.assertions(2);

            const configService = PlatformTest.get<ConfigService>(ConfigService);
            const { config } = configService;
            const [development] = config.knowledgeBases;
            const adapter = sources.adapter;

            vi.spyOn(configService, 'config', 'get').mockReturnValue({ ...config, knowledgeBases: [development, { ...development, id: 'other' }] });
            // `development`, which holds the corpus, has no `kb.yaml`; `other`, which holds nothing, has one.
            vi.spyOn(sources, 'get').mockImplementation((...args: unknown[]) =>
                (args[0] as KnowledgeBaseConfig).id === 'development' ? { changes: adapter.changes } : adapter);

            const response = await search({ q: 'pods' });

            expect(response.status).toBe(200);
            expect(response.body.results).toEqual([]);
        });
    });

    describe('validation', () => {
        it('rejects a model no searched knowledge base is embedded with', async () => {
            expect.assertions(1);

            expect((await search({ q: 'x', model: 'other:1b' })).status).toBe(400);
        });
    });

    describe('request log', () => {
        type LogRecord = Record<string, unknown>;

        let written: LogRecord[];

        /**
         * The request line for `url`, as the shared Winston instance received it — after the
         * `metaProvider` fields are merged in. Polled: Ts.ED writes it on the response's `finish`,
         * which can land after supertest has the response.
         */
        const requestLine = async (url: string): Promise<LogRecord> =>
            vi.waitFor(() => {
                const line = written.find((record) => record.scope === 'HTTP_REQUEST' && record.url === url);

                if (CommonUtils.isUndefined(line)) {
                    throw new Error(`No request line for ${url} yet.`);
                }

                return line;
            });

        beforeEach(() => {
            written = [];
            const winston = (PlatformTest.get<Logger>(Logger) as unknown as { logger: { log: (record: LogRecord) => unknown } }).logger;

            vi.spyOn(winston, 'log').mockImplementation((record: LogRecord) => written.push(record));
        });
        afterEach(() => vi.restoreAllMocks());

        it('names the caller and keeps the query, but carries no body and no credential', async () => {
            expect.assertions(8);

            const token = await TestTokenMinter.mint({ subject: 'ak-development-kb-mcp-client_credentials', claims: { roles: [API_ROLES.READER] } });
            const response = await search({ q: 'Why does a pod keep the old environment after a ConfigMap edit?' }, token);
            const line = await requestLine('/search');

            expect(response.body.results[0].snippet).not.toHaveLength(0);
            expect(line).toMatchObject({
                message: 'Request completed',
                method: 'GET',
                status: 200,
                duration: expect.any(Number),
                principalSubject: 'ak-development-kb-mcp-client_credentials',
                principalKind: 'human',
                principalIssuer: 'https://issuer.test/'
            });
            expect(line.query).toContain('ConfigMap edit');
            expect(line).not.toHaveProperty('response');
            expect(line).not.toHaveProperty('request');
            expect(JSON.stringify(line)).not.toContain(response.body.results[0].snippet);
            expect(JSON.stringify(line)).not.toContain(token);
            expect(line.headers).toContain('"authorization":"***"');
        });

        it('names nobody on a refused credential, and does not log it', async () => {
            expect.assertions(3);

            const [, authorization] = (await TestTokens.refusedCredentials())[0];

            await request.get('/search').query({ q: 'pods' }).set('Authorization', authorization);
            const line = await requestLine('/search');

            expect(line).toMatchObject({ message: 'Request failed', status: 401 });
            expect(Object.keys(line).filter((key) => key.startsWith('principal'))).toEqual([]);
            expect(JSON.stringify(line)).not.toContain(authorization.replace('Bearer ', ''));
        });
    });
});
