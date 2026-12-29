import { createServer, type IncomingHttpHeaders, type Server as HttpServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { Serializer } from '@radoslavirha/tsed-common';
import { Logger } from '@radoslavirha/tsed-logger';
import { ObjectUtils } from '@radoslavirha/utils';
import { getInterceptorOptions } from '@tsed/di';
import { BadGateway, GatewayTimeout } from '@tsed/exceptions';
import { PlatformTest } from '@tsed/platform-http/testing';
import SuperTest from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConventionsResponseDTO } from '../endpoints/knowledge-base-api/dto/ConventionsResponseDTO.js';
import { DocumentDeleteResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentDeleteResponseDTO.js';
import { DocumentLinksResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentLinksResponseDTO.js';
import { DocumentsImpactResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentsImpactResponseDTO.js';
import { DocumentsGraphResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentsGraphResponseDTO.js';
import { DocumentListResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentListResponseDTO.js';
import { DocumentResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentResponseDTO.js';
import { DocumentWriteResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentWriteResponseDTO.js';
import { SearchResponseDTO } from '../endpoints/knowledge-base-api/dto/SearchResponseDTO.js';
import { KnowledgeBaseApiEndpoint } from '../endpoints/knowledge-base-api/KnowledgeBaseApiEndpoint.js';
import { McpSettings } from '../mcp/McpSettings.js';
import { Server } from '../Server.js';
import { ConfigService } from '../services/ConfigService.js';
import { KnowledgeBaseRole } from '../models/config/KnowledgeBaseRole.enum.js';
import { McpSearchConfigSchema } from '../models/config/McpSearchConfig.js';
import { TEST_PUBLIC_URL, TEST_ROLES, TEST_SERVER, TEST_SERVERS } from '../test/fixtures.js';
import { TestTokens } from '../test/TestTokens.js';
import * as tools from './index.js';

const MCP_HEADERS = { Accept: 'application/json, text/event-stream', 'Content-Type': 'application/json' };

/** The arguments each writing tool takes, enough to call it. */
const WRITES: [string, object][] = [
    ['write', { id: 'users/jdoe/a/b.md', content: '# X', version: 'b1' }],
    ['delete', { id: 'users/jdoe/a/b.md', version: 'b1', reason: 'a mistake' }]
];

/** As http-provider reports an upstream answer: a BadGateway whose origin is the Axios error. */
const upstream = (status: number, data: object): BadGateway => new BadGateway(
    `External API KNOWLEDGE_BASE_API responded with ${status}`,
    Object.assign(new Error(`Request failed with status code ${status}`), { isAxiosError: true, response: { status, data } })
);

const DOCUMENT = {
    kb: 'development',
    externalId: 'notes/2026-01-01-a-note.md',
    title: 'A note',
    date: '2026-01-01',
    url: null,
    version: 'c1',
    metadata: { type: 'gotcha' },
    computed: { area: 'notes' },
    content: '# A note\n\nBody.'
};

describe('Tools (integration, through MCP)', () => {
    let request: SuperTest.Agent;
    let api: KnowledgeBaseApiEndpoint;
    let id = 0;

    /** One JSON-RPC call to the MCP endpoint; resolves to its `result`. */
    const send = async (method: string, params?: object): Promise<{ result?: Record<string, unknown>; error?: { code: number; message: string } }> =>
        (await request.post('/development').set(MCP_HEADERS).send({ jsonrpc: '2.0', id: ++id, method, params })).body;
    const call = async (method: string, params?: object): Promise<Record<string, unknown>> => (await send(method, params)).result!;
    const callTool = (name: string, args: object = {}): Promise<Record<string, unknown>> => call('tools/call', { name, arguments: args });

    // index.ts builds the endpoints and registers the tools the same way.
    beforeEach(PlatformTest.bootstrap(Server, {
        mcp: McpSettings.build(
            { publicURL: TEST_PUBLIC_URL, mcpServers: TEST_SERVERS },
            { version: '9.9.9' },
            ObjectUtils.values(tools)
        )
    }));
    beforeEach(async () => {
        request = SuperTest.agent(PlatformTest.callback()).set('Authorization', `Bearer ${await TestTokens.user()}`);
        api = PlatformTest.get<KnowledgeBaseApiEndpoint>(KnowledgeBaseApiEndpoint);
    });
    afterEach(PlatformTest.reset);
    afterEach(() => vi.restoreAllMocks());

    /** The caller's token for the rest of the test, holding `roles`. */
    const signInWith = async (roles: string[]): Promise<void> => {
        request = SuperTest.agent(PlatformTest.callback()).set('Authorization', `Bearer ${await TestTokens.user({ claims: { roles } })}`);
    };
    const listedNames = async (): Promise<string[]> => ((await call('tools/list')).tools as { name: string }[]).map(({ name }) => name).sort();

    it('shows a reader the seven reading tools only', async () => {
        expect.assertions(1);

        await expect(listedNames()).resolves.toEqual(['conventions', 'impact', 'link_audit', 'links', 'list', 'read', 'search']);
    });

    it('shows an editor, who holds both roles, all nine tools', async () => {
        expect.assertions(1);

        await signInWith([TEST_ROLES.READER, TEST_ROLES.EDITOR]);

        await expect(listedNames()).resolves.toEqual(['conventions', 'delete', 'impact', 'link_audit', 'links', 'list', 'read', 'search', 'write']);
    });

    it('shows a caller holding only the editor role the writing tools only: exact strings, no hierarchy', async () => {
        expect.assertions(1);

        await signInWith([TEST_ROLES.EDITOR]);

        await expect(listedNames()).resolves.toEqual(['delete', 'write']);
    });

    it('lists the nine tools, each with an input and an output schema, none taking a knowledge base', async () => {
        expect.assertions(3);

        await signInWith([TEST_ROLES.READER, TEST_ROLES.EDITOR]);
        const { tools: listed } = await call('tools/list') as { tools: { name: string; inputSchema: { properties?: object }; outputSchema?: object }[] };

        expect(listed.map((tool) => tool.name).sort()).toEqual(['conventions', 'delete', 'impact', 'link_audit', 'links', 'list', 'read', 'search', 'write']);
        expect(listed.every((tool) => !Object.keys(tool.inputSchema.properties ?? {}).includes('kb'))).toBe(true);
        expect(listed.every((tool) => tool.inputSchema && tool.outputSchema)).toBe(true);
    });

    it('marks the reading tools read-only and the writing ones not, only delete as destructive, none open-world', async () => {
        expect.assertions(1);

        await signInWith([TEST_ROLES.READER, TEST_ROLES.EDITOR]);
        const { tools: listed } = await call('tools/list') as { tools: { name: string; annotations: { readOnlyHint?: boolean; destructiveHint?: boolean; openWorldHint?: boolean } }[] };

        // MCP clients that ask before running a tool which changes something read these.
        expect(Object.fromEntries(listed.map(({ name, annotations }) => [name, [annotations.readOnlyHint, annotations.destructiveHint, annotations.openWorldHint]]))).toEqual({
            conventions: [true, undefined, false],
            impact: [true, undefined, false],
            link_audit: [true, undefined, false],
            links: [true, undefined, false],
            list: [true, undefined, false],
            read: [true, undefined, false],
            search: [true, undefined, false],
            write: [false, false, false],
            delete: [false, true, false]
        });
    });

    it('every tool declares the least role it needs: a tool without @RequireRole would be open to any caller', () => {
        const declared = ObjectUtils.values(tools).flatMap((tool) => Object.getOwnPropertyNames(tool.prototype)
            .filter((name) => name !== 'constructor')
            .map((name) => [`${tool.name}.${name}`, getInterceptorOptions<KnowledgeBaseRole | undefined>(tool, name)]));

        expect(declared.length).toBeGreaterThan(0);
        expect(declared.filter(([, level]) => !Object.values(KnowledgeBaseRole).includes(level as KnowledgeBaseRole))).toEqual([]);
    });

    it('a caller holding another of the endpoint\'s roles, but not the tool\'s, who calls it anyway is refused before the API is called', async () => {
        expect.assertions(2);

        const search = vi.spyOn(api, 'search');

        // Passes the door (it holds an endpoint role) but lacks READER, which `search` declares.
        await signInWith([TEST_ROLES.EDITOR]);

        // Its server has no such tool: the same answer as for a tool that does not exist.
        await expect(send('tools/call', { name: 'search', arguments: { query: 'q' } })).resolves.toEqual(expect.objectContaining({ error: { code: -32602, message: 'Tool search not found' } }));
        expect(search).not.toHaveBeenCalled();
    });

    it.each(WRITES)('%s: a reader who calls it anyway, though not shown it, is refused before the API is called', async (name, args) => {
        expect.assertions(2);

        const calls = [vi.spyOn(api, 'writeDocument'), vi.spyOn(api, 'deleteDocument')];

        await expect(send('tools/call', { name, arguments: args })).resolves.toEqual(expect.objectContaining({ error: { code: -32602, message: `Tool ${name} not found` } }));
        expect(calls.filter((spy) => spy.mock.calls.length > 0)).toEqual([]);
    });

    describe('as an editor', () => {
        beforeEach(async () => {
            request = SuperTest.agent(PlatformTest.callback())
                .set('Authorization', `Bearer ${await TestTokens.user({ subject: 'radoslav', claims: { roles: [TEST_ROLES.READER, TEST_ROLES.EDITOR] } })}`);
        });

        it('write: creates a nested document without a version, in the endpoint\'s knowledge base, for the token\'s user', async () => {
            expect.assertions(3);

            const write = vi.spyOn(api, 'writeDocument').mockResolvedValue(Serializer.deserialize({ id: 'users/jdoe/a/b.md', version: 'b1', commit: 'c1' }, DocumentWriteResponseDTO));

            const result = await callTool('write', { id: 'users/jdoe/a/b.md', content: '# B', author: 'someone-else' });

            expect(result.isError).toBeUndefined();
            // An `author` argument is no input: the user comes from the verified token only.
            expect(write).toHaveBeenCalledWith(expect.objectContaining({ kb: 'development', id: 'users/jdoe/a/b.md', content: '# B', version: undefined }), 'radoslav');
            expect(result.structuredContent).toEqual({ id: 'users/jdoe/a/b.md', version: 'b1', commit: 'c1' });
        });

        it('write: commits the whole document at the caller\'s version, and returns the new one', async () => {
            expect.assertions(3);

            const write = vi.spyOn(api, 'writeDocument').mockResolvedValue(Serializer.deserialize({ id: 'users/jdoe/a/b.md', version: 'b2', commit: 'c2' }, DocumentWriteResponseDTO));

            const result = await callTool('write', { ...WRITES[0][1], kb: 'home' });

            expect(result.isError).toBeUndefined();
            expect(write).toHaveBeenCalledWith(expect.objectContaining({ kb: 'development', id: 'users/jdoe/a/b.md', content: '# X', version: 'b1' }), 'radoslav');
            expect(result.structuredContent).toEqual({ id: 'users/jdoe/a/b.md', version: 'b2', commit: 'c2' });
        });

        it('delete: deletes at the caller\'s version with the reason', async () => {
            expect.assertions(3);

            const remove = vi.spyOn(api, 'deleteDocument').mockResolvedValue(Serializer.deserialize({ id: 'users/jdoe/a/b.md', commit: 'c3' }, DocumentDeleteResponseDTO));

            const result = await callTool('delete', WRITES[1][1]);

            expect(result.isError).toBeUndefined();
            expect(remove).toHaveBeenCalledWith(expect.objectContaining({ kb: 'development', id: 'users/jdoe/a/b.md', version: 'b1', reason: 'a mistake' }), 'radoslav');
            expect(result.structuredContent).toEqual({ id: 'users/jdoe/a/b.md', commit: 'c3' });
        });

        it('write: the request log carries no tool arguments — a document is knowledge-base content and may hold a secret the API refuses', async () => {
            expect.assertions(2);

            vi.spyOn(api, 'writeDocument').mockResolvedValue(Serializer.deserialize({ id: 'users/jdoe/a/b.md', version: 'b2', commit: 'c2' }, DocumentWriteResponseDTO));
            const httpLog = (PlatformTest.get<Logger>(Logger) as unknown as { httpLog: { info: (...args: unknown[]) => void } }).httpLog;
            const info = vi.spyOn(httpLog, 'info');

            await callTool('write', { ...WRITES[0][1], content: '# X\n\ntoken: ghp_SECRETSECRETSECRETSECRETSECRETSECRET' });

            expect(info).toHaveBeenCalledWith('Request completed', expect.objectContaining({ url: '/development' }));
            expect(JSON.stringify(info.mock.calls)).not.toContain('ghp_SECRET');
        });

        it('write: a refusal reaches the caller with the document as it is now, to apply the change to and retry with', async () => {
            expect.assertions(2);

            const body = {
                name: 'CONFLICT',
                message: 'users/jdoe/a/b.md has changed since version b1. Apply your change to the current document and write it with its version.',
                status: 409,
                errors: [],
                data: { current: { content: '# X, edited elsewhere', version: 'b7' } }
            };

            vi.spyOn(api, 'writeDocument').mockRejectedValue(upstream(409, body));

            const result = await callTool('write', WRITES[0][1]);

            expect(result.isError).toBe(true);
            expect(JSON.parse((result.content as { text: string }[])[0].text)).toEqual({
                status_code: 409,
                code: 'E_MCP_TOOL_CONFLICT',
                message: body.message,
                current: { content: '# X, edited elsewhere', version: 'b7' }
            });
        });

        it('write: a create on a path that already exists reaches the caller as a refusal holding it', async () => {
            expect.assertions(2);

            // A retried create whose first try landed: the document as committed.
            const body = {
                name: 'CONFLICT',
                message: 'users/jdoe/a/b.md already exists. Apply your change to the current document and write it with its version.',
                status: 409,
                errors: [],
                data: { current: { content: '---\ntype: gotcha\n---\n# A gotcha', version: 'b1' } }
            };

            vi.spyOn(api, 'writeDocument').mockRejectedValue(upstream(409, body));

            const result = await callTool('write', { id: 'users/jdoe/a/b.md', content: '# A gotcha' });

            expect(result.isError).toBe(true);
            expect(JSON.parse((result.content as { text: string }[])[0].text)).toEqual(expect.objectContaining({ current: body.data.current }));
        });

        it('delete: a document that is gone says so', async () => {
            expect.assertions(2);

            vi.spyOn(api, 'deleteDocument').mockRejectedValue(upstream(404, { name: 'NOT_FOUND', message: 'users/jdoe/a/b.md no longer exists.', status: 404, errors: [] }));

            const result = await callTool('delete', WRITES[1][1]);

            expect(result.isError).toBe(true);
            expect(JSON.stringify(result.content)).toContain('users/jdoe/a/b.md no longer exists.');
        });
    });

    it('search: hits for the query in the endpoint\'s knowledge base, with the default limit when none is given', async () => {
        expect.assertions(3);

        const search = vi.spyOn(api, 'search').mockResolvedValue(Serializer.deserialize({
            mode: 'VECTOR',
            models: [],
            results: [{
                kb: 'development',
                externalId: DOCUMENT.externalId,
                anchor: `${DOCUMENT.externalId}#body`,
                title: 'A note',
                heading: 'Body',
                snippet: 'Body.',
                score: 0.5,
                date: '2026-01-01',
                url: null,
                metadata: DOCUMENT.metadata,
                computed: DOCUMENT.computed
            }]
        }, SearchResponseDTO));

        const result = await callTool('search', { query: 'what is the note about?', filter: 'area:notes' });

        expect(result.isError).toBeUndefined();
        // No `search` block in config/test.json: the defaults, the weights sent all the same.
        expect(search).toHaveBeenCalledWith(expect.objectContaining({ q: 'what is the note about?', kb: 'development', filter: 'area:notes', limit: 8, fullTextWeight: 0, vectorWeight: 1 }));
        expect(result.structuredContent).toEqual({
            hits: [{ id: DOCUMENT.externalId, anchor: `${DOCUMENT.externalId}#body`, title: 'A note', heading: 'Body', snippet: 'Body.', date: '2026-01-01', metadata: { type: 'gotcha' }, computed: { area: 'notes' } }]
        });
    });

    it('search: a section before the first heading has an empty heading, which the output schema accepts', async () => {
        expect.assertions(2);

        // As the API sends it for a document's opening text.
        vi.spyOn(api, 'search').mockResolvedValue(Serializer.deserialize({
            mode: 'VECTOR',
            models: [],
            results: [{ kb: 'development', externalId: DOCUMENT.externalId, anchor: DOCUMENT.externalId, title: 'A note', heading: '', snippet: 'Intro.', score: 0.5, date: null, url: null, metadata: {}, computed: {} }]
        }, SearchResponseDTO));

        const result = await callTool('search', { query: 'q' });

        expect(result.isError).toBeUndefined();
        expect(result.structuredContent).toEqual({ hits: [expect.objectContaining({ heading: '', date: null })] });
    });

    it('search: a caller cannot reach another knowledge base by naming one', async () => {
        expect.assertions(1);

        const search = vi.spyOn(api, 'search').mockResolvedValue(Serializer.deserialize({ mode: 'VECTOR', models: [], results: [] }, SearchResponseDTO));

        const result = await callTool('search', { query: 'q', kb: 'home' });

        // An argument the tool does not declare is ignored, not refused: the call succeeds, on `development`.
        expect({ isError: result.isError, kbs: search.mock.calls.map(([query]) => query.kb) }).toEqual({ isError: undefined, kbs: ['development'] });
    });

    it('search: refuses a limit above 50, the API\'s cap, before calling the API', async () => {
        expect.assertions(2);

        const search = vi.spyOn(api, 'search');

        const result = await callTool('search', { query: 'q', limit: 51 });

        expect(result.isError).toBe(true);
        expect(search).not.toHaveBeenCalled();
    });

    describe('search settings of the endpoint', () => {
        /** Gives the `/development` endpoint a `search` block for the rest of the test. */
        const configure = (search: object): void => {
            const configService = PlatformTest.get<ConfigService>(ConfigService);
            const servers = configService.config.mcpServers;

            vi.spyOn(configService, 'config', 'get').mockReturnValue({
                ...configService.config,
                mcpServers: servers.map((server) => server.path === TEST_SERVER.path ? { ...server, search: McpSearchConfigSchema.parse(search) } : server)
            });
        };
        const empty = (): void => {
            vi.spyOn(api, 'search').mockResolvedValue(Serializer.deserialize({ mode: 'VECTOR', models: [], results: [] }, SearchResponseDTO));
        };

        it('passes the largest limit the tool accepts unchanged under the default max of 50', async () => {
            expect.assertions(1);

            empty();
            await callTool('search', { query: 'q', limit: 50 });

            expect(api.search).toHaveBeenCalledWith(expect.objectContaining({ limit: 50 }));
        });

        it('passes a limit within the max unchanged', async () => {
            expect.assertions(1);

            empty();
            await callTool('search', { query: 'q', limit: 3 });

            expect(api.search).toHaveBeenCalledWith(expect.objectContaining({ limit: 3 }));
        });

        it('uses the endpoint\'s default and max limit, model and weights', async () => {
            expect.assertions(2);

            configure({ defaultLimit: 12, maxLimit: 30, model: 'qwen3-embedding:0.6b', weights: { vector: 0.7, fullText: 0.3 } });
            empty();
            await callTool('search', { query: 'q' });
            await callTool('search', { query: 'q', limit: 45 });

            expect(api.search).toHaveBeenNthCalledWith(1, expect.objectContaining({ limit: 12, model: 'qwen3-embedding:0.6b', vectorWeight: 0.7, fullTextWeight: 0.3 }));
            expect(api.search).toHaveBeenNthCalledWith(2, expect.objectContaining({ limit: 30 }));
        });

        it('leaves the model out when the endpoint names none, so the API uses the knowledge base\'s first', async () => {
            expect.assertions(1);

            empty();
            await callTool('search', { query: 'q' });

            expect(vi.mocked(api.search).mock.calls[0][0].model).toBeUndefined();
        });

        it('ignores a model or weights the agent sends: they are config, never tool arguments', async () => {
            expect.assertions(1);

            empty();
            await callTool('search', { query: 'q', model: 'other', vectorWeight: 0, fullTextWeight: 5 });

            expect(api.search).toHaveBeenCalledWith(expect.objectContaining({ model: undefined, vectorWeight: 1, fullTextWeight: 0 }));
        });

        describe('with reserved places', () => {
            const RESERVED = { filter: 'kind:short', limit: 4 };
            const HIT = { title: 'T', heading: 'Body', snippet: 's', date: null, metadata: {}, computed: {} };
            /** The API's answer with one section of each document. */
            const found = (...documents: string[]): SearchResponseDTO => Serializer.deserialize({
                mode: 'VECTOR',
                models: [],
                results: documents.map((externalId) => ({ kb: 'development', externalId, anchor: externalId, score: 0.5, url: null, ...HIT }))
            }, SearchResponseDTO);

            beforeEach(() => configure({ reserved: RESERVED }));

            it('returns them beside the hits, which the output schema accepts', async () => {
                expect.assertions(4);

                const search = vi.spyOn(api, 'search').mockImplementation(async ({ filter }) => filter === RESERVED.filter ? found('specs/a.md', 'notes/b.md') : found('specs/a.md'));

                const result = await callTool('search', { query: 'q' });

                expect(result.isError).toBeUndefined();
                expect(search).toHaveBeenCalledTimes(2);
                expect(search).toHaveBeenCalledWith(expect.objectContaining({ q: 'q', kb: 'development', filter: RESERVED.filter, limit: 20 }));
                expect(result.structuredContent).toEqual({
                    hits: [{ id: 'specs/a.md', anchor: 'specs/a.md', ...HIT }],
                    reserved: [{ id: 'notes/b.md', anchor: 'notes/b.md', ...HIT }]
                });
            });

            it('returns an empty list when nothing was found for them', async () => {
                expect.assertions(1);

                empty();

                await expect(callTool('search', { query: 'q' })).resolves.toEqual(expect.objectContaining({ structuredContent: { hits: [], reserved: [] } }));
            });

            it('leaves them out when the caller filters', async () => {
                expect.assertions(2);

                empty();

                await expect(callTool('search', { query: 'q', filter: 'area:notes' })).resolves.toEqual(expect.objectContaining({ structuredContent: { hits: [] } }));
                expect(api.search).toHaveBeenCalledTimes(1);
            });

            it('is an error when only the search for them fails', async () => {
                expect.assertions(2);

                vi.spyOn(api, 'search').mockImplementation(async ({ filter }) => {
                    if (filter === RESERVED.filter) {
                        throw new GatewayTimeout('External API KNOWLEDGE_BASE_API did not respond in time.');
                    }

                    return found('specs/a.md');
                });

                const result = await callTool('search', { query: 'q' });

                expect(result.isError).toBe(true);
                expect(JSON.stringify(result.content)).toContain('did not respond in time');
            });
        });
    });

    it('conventions: the endpoint\'s knowledge base\'s conventions, with structured content its output schema accepts', async () => {
        expect.assertions(3);

        const conventions = vi.spyOn(api, 'conventions').mockResolvedValue(Serializer.deserialize({
            kb: 'development',
            id: 'dev-kb',
            path: 'README.md',
            markdown: '# House rules\n',
            version: 'b1'
        }, ConventionsResponseDTO));

        const result = await callTool('conventions', { kb: 'home' });

        expect(result.isError).toBeUndefined();
        // A `kb` argument is ignored, as on every tool: the endpoint is its knowledge base.
        expect(conventions).toHaveBeenCalledWith(expect.objectContaining({ kb: 'development' }));
        expect(result.structuredContent).toEqual({ id: 'dev-kb', path: 'README.md', markdown: '# House rules\n' });
    });

    it('conventions: a knowledge base that publishes none answers empty markdown, not an error', async () => {
        expect.assertions(2);

        vi.spyOn(api, 'conventions').mockResolvedValue(Serializer.deserialize({ kb: 'development', id: 'dev-kb', path: null, markdown: null, version: null }, ConventionsResponseDTO));

        const result = await callTool('conventions');

        expect(result.isError).toBeUndefined();
        expect(result.structuredContent).toEqual({ id: 'dev-kb', path: null, markdown: '' });
    });

    it('read: the whole document from the endpoint\'s knowledge base, with structured content its output schema accepts', async () => {
        expect.assertions(3);

        const document = vi.spyOn(api, 'document').mockResolvedValue(Serializer.deserialize(DOCUMENT, DocumentResponseDTO));

        const result = await callTool('read', { id: DOCUMENT.externalId });

        expect(result.isError).toBeUndefined();
        expect(document).toHaveBeenCalledWith(expect.objectContaining({ id: DOCUMENT.externalId, kb: 'development' }));
        expect(result.structuredContent).toEqual({
            id: DOCUMENT.externalId,
            title: 'A note',
            date: '2026-01-01',
            metadata: { type: 'gotcha' },
            computed: { area: 'notes' },
            version: 'c1',
            markdown: '# A note\n\nBody.'
        });
    });

    it('read: a caller cannot reach another knowledge base by naming one', async () => {
        expect.assertions(1);

        const document = vi.spyOn(api, 'document').mockResolvedValue(Serializer.deserialize(DOCUMENT, DocumentResponseDTO));

        const result = await callTool('read', { kb: 'home', id: DOCUMENT.externalId });

        // An argument the tool does not declare is ignored, not refused: the call succeeds, on `development`.
        expect({ isError: result.isError, kbs: document.mock.calls.map(([query]) => query.kb) }).toEqual({ isError: undefined, kbs: ['development'] });
    });

    it('read: a document that is only frontmatter has empty markdown, which the output schema accepts', async () => {
        expect.assertions(2);

        vi.spyOn(api, 'document').mockResolvedValue(Serializer.deserialize({ ...DOCUMENT, content: '' }, DocumentResponseDTO));

        const result = await callTool('read', { id: DOCUMENT.externalId });

        expect(result.isError).toBeUndefined();
        expect(result.structuredContent).toEqual(expect.objectContaining({ markdown: '' }));
    });

    it('read: an id nobody holds says to search first', async () => {
        expect.assertions(2);

        // As http-provider reports it: a BadGateway whose origin is the upstream's Axios error.
        const upstream = Object.assign(new Error('Request failed with status code 404'), { isAxiosError: true, response: { status: 404 } });

        vi.spyOn(api, 'document').mockRejectedValue(new BadGateway('External API KNOWLEDGE_BASE_API responded with 404', upstream));

        const result = await callTool('read', { id: 'notes/missing.md' });

        expect(result.isError).toBe(true);
        expect(JSON.stringify(result.content)).toContain('Take the id from a search hit');
    });

    it('links: the document\'s links both ways, with structured content its output schema accepts, in the endpoint\'s knowledge base', async () => {
        expect.assertions(3);

        const response = {
            forward: [
                { kb: 'dev-kb', id: 'notes/gone.md', url: null, anchor: 'fact', origin: 'body', exists: false, reason: 'missing', title: null },
                { kb: null, id: null, url: 'https://example.com/', anchor: null, origin: 'frontmatter:superseded_by', exists: null, reason: null, title: null }
            ],
            backlinks: [{ kb: 'loxone', id: 'notes/other.md', anchor: null, origin: 'body', title: 'Other', metadata: { status: 'draft' }, computed: { area: 'notes' } }]
        };
        const links = vi.spyOn(api, 'links').mockResolvedValue(Serializer.deserialize(response, DocumentLinksResponseDTO));
        vi.spyOn(api, 'conventions').mockResolvedValue(Serializer.deserialize({ kb: 'development', id: 'dev-kb', path: null, markdown: null, version: null }, ConventionsResponseDTO));

        const result = await callTool('links', { id: DOCUMENT.externalId, kb: 'home', metadata: true });

        expect(result.isError).toBeUndefined();
        expect(links).toHaveBeenCalledWith(expect.objectContaining({ id: DOCUMENT.externalId, kb: 'development', include: 'metadata,computed' }));
        // The caller holds no role on `loxone`: its document's title and frontmatter are not theirs to see.
        expect(result.structuredContent).toEqual({
            ...response,
            backlinks: [{ kb: 'loxone', id: 'notes/other.md', anchor: null, origin: 'body', title: null, metadata: null, computed: null }]
        });
    });

    it('links: a caller holding no role on another knowledge base gets no title or metadata of its documents', async () => {
        expect.assertions(1);

        // The API answered this server's own client, which reads every knowledge base, so it filled in loxone's title and frontmatter.
        const response = {
            forward: [],
            backlinks: [{ kb: 'loxone', id: 'notes/secret-plan.md', anchor: null, origin: 'body', title: 'Secret plan', metadata: { owner: 'jdoe' }, computed: { area: 'notes' } }]
        };
        vi.spyOn(api, 'links').mockResolvedValue(Serializer.deserialize(response, DocumentLinksResponseDTO));
        vi.spyOn(api, 'conventions').mockResolvedValue(Serializer.deserialize({ kb: 'development', id: 'dev-kb', path: null, markdown: null, version: null }, ConventionsResponseDTO));

        const result = await callTool('links', { id: DOCUMENT.externalId, metadata: true });

        expect((result.structuredContent as { backlinks: object[] }).backlinks).toEqual([
            { kb: 'loxone', id: 'notes/secret-plan.md', anchor: null, origin: 'body', title: null, metadata: null, computed: null }
        ]);
    });

    it('links: without metadata the upstream call carries no include, and no link carries the fields', async () => {
        expect.assertions(3);

        const links = vi.spyOn(api, 'links').mockResolvedValue(Serializer.deserialize({
            forward: [],
            backlinks: [
                { kb: 'dev-kb', id: 'notes/own.md', anchor: null, origin: 'body', title: 'Own' },
                { kb: 'loxone', id: 'notes/other.md', anchor: null, origin: 'body', title: 'Other' }
            ]
        }, DocumentLinksResponseDTO));
        vi.spyOn(api, 'conventions').mockResolvedValue(Serializer.deserialize({ kb: 'development', id: 'dev-kb', path: null, markdown: null, version: null }, ConventionsResponseDTO));

        const result = await callTool('links', { id: DOCUMENT.externalId });

        expect(result.isError).toBeUndefined();
        expect(result.structuredContent).toEqual({
            forward: [],
            backlinks: [
                { kb: 'dev-kb', id: 'notes/own.md', anchor: null, origin: 'body', title: 'Own' },
                { kb: 'loxone', id: 'notes/other.md', anchor: null, origin: 'body', title: null }
            ]
        });
        expect(links).toHaveBeenCalledWith(expect.objectContaining({ id: DOCUMENT.externalId, include: undefined }));
    });

    it('links: an id nobody holds says to search first', async () => {
        expect.assertions(2);

        vi.spyOn(api, 'links').mockRejectedValue(upstream(404, { name: 'NOT_FOUND', message: 'Not found.' }));

        const result = await callTool('links', { id: 'notes/missing.md' });

        expect(result.isError).toBe(true);
        expect(JSON.stringify(result.content)).toContain('Take the id from a search hit');
    });

    it('links: any other upstream failure reaches the caller as it is', async () => {
        expect.assertions(2);

        vi.spyOn(api, 'links').mockRejectedValue(new GatewayTimeout('External API KNOWLEDGE_BASE_API did not respond in time.'));

        const result = await callTool('links', { id: DOCUMENT.externalId });

        expect(result.isError).toBe(true);
        expect(JSON.stringify(result.content)).toContain('did not respond in time');
    });

    it('impact: the documents that depend on the given ones, in the endpoint\'s knowledge base, without title or metadata of one the caller cannot read', async () => {
        expect.assertions(3);

        const own = { kb: 'dev-kb', id: 'guides/orders.md', title: 'Orders', distance: 1, via: [{ kb: 'dev-kb', id: DOCUMENT.externalId }], metadata: { status: 'draft' } };
        const foreign = { kb: 'loxone', id: 'notes/other.md', distance: 2, via: [{ kb: 'dev-kb', id: 'guides/orders.md' }] };
        // The API answered this server's own client, which reads every knowledge base, so it filled in loxone's title and frontmatter.
        const impact = vi.spyOn(api, 'impact').mockResolvedValue(Serializer.deserialize({
            dependents: [own, { ...foreign, title: 'Secret plan', metadata: { owner: 'jdoe' } }]
        }, DocumentsImpactResponseDTO));
        vi.spyOn(api, 'conventions').mockResolvedValue(Serializer.deserialize({ kb: 'development', id: 'dev-kb', path: null, markdown: null, version: null }, ConventionsResponseDTO));

        const result = await callTool('impact', { ids: [DOCUMENT.externalId, 'notes/b.md'], kb: 'home', metadata: true });

        expect(result.isError).toBeUndefined();
        expect(impact).toHaveBeenCalledWith(expect.objectContaining({ kb: 'development', ids: [DOCUMENT.externalId, 'notes/b.md'], include: 'metadata' }));
        expect(result.structuredContent).toEqual({ dependents: [own, { ...foreign, title: null, metadata: null }] });
    });

    it('impact: without metadata the upstream call carries no include, and no document carries the field', async () => {
        expect.assertions(2);

        const dependent = { id: 'notes/other.md', distance: 1, via: [{ kb: 'dev-kb', id: DOCUMENT.externalId }] };
        const impact = vi.spyOn(api, 'impact').mockResolvedValue(Serializer.deserialize({
            dependents: [{ ...dependent, kb: 'dev-kb', title: 'Own' }, { ...dependent, kb: 'loxone', title: 'Other' }]
        }, DocumentsImpactResponseDTO));
        vi.spyOn(api, 'conventions').mockResolvedValue(Serializer.deserialize({ kb: 'development', id: 'dev-kb', path: null, markdown: null, version: null }, ConventionsResponseDTO));

        const result = await callTool('impact', { ids: [DOCUMENT.externalId] });

        expect(result.structuredContent).toEqual({ dependents: [{ ...dependent, kb: 'dev-kb', title: 'Own' }, { ...dependent, kb: 'loxone', title: null }] });
        expect(impact).toHaveBeenCalledWith(expect.objectContaining({ include: undefined }));
    });

    it('impact: one document with an empty title does not fail the whole list', async () => {
        expect.assertions(2);

        const dependents = [{ kb: 'dev-kb', id: 'notes/untitled.md', title: '', distance: 1, via: [{ kb: 'dev-kb', id: DOCUMENT.externalId }] }];
        vi.spyOn(api, 'impact').mockResolvedValue(Serializer.deserialize({ dependents }, DocumentsImpactResponseDTO));
        vi.spyOn(api, 'conventions').mockResolvedValue(Serializer.deserialize({ kb: 'development', id: 'dev-kb', path: null, markdown: null, version: null }, ConventionsResponseDTO));

        const result = await callTool('impact', { ids: [DOCUMENT.externalId] });

        expect(result.isError).toBeUndefined();
        expect(result.structuredContent).toEqual({ dependents });
    });

    it('impact: an empty list when nothing declares a dependency', async () => {
        expect.assertions(2);

        vi.spyOn(api, 'impact').mockResolvedValue(Serializer.deserialize({ dependents: [] }, DocumentsImpactResponseDTO));
        vi.spyOn(api, 'conventions').mockResolvedValue(Serializer.deserialize({ kb: 'development', id: 'dev-kb', path: null, markdown: null, version: null }, ConventionsResponseDTO));

        const result = await callTool('impact', { ids: [DOCUMENT.externalId] });

        expect(result.isError).toBeUndefined();
        expect(result.structuredContent).toEqual({ dependents: [] });
    });

    it.each([
        ['a knowledge base that does not configure impact', 501, 'NOT_IMPLEMENTED', 'Impact is not configured for knowledge base development: its kb.yaml has no impact block.'],
        ['ids nobody holds', 404, 'NOT_FOUND', 'Document not found: notes/missing.md, notes/gone.md'],
        ['input the API refuses', 400, 'BAD_REQUEST', 'id has an anchor: notes/a.md#fact']
    ])('impact: %s is an error in the API\'s own words, never an empty list', async (_case, status, name, message) => {
        expect.assertions(3);

        vi.spyOn(api, 'impact').mockRejectedValue(upstream(status, { name, message, status }));

        const result = await callTool('impact', { ids: ['notes/missing.md'] });

        expect(result.isError).toBe(true);
        expect(JSON.stringify(result.content)).toContain(message);
        expect(result.structuredContent).not.toHaveProperty('dependents');
    });

    it('impact: any other upstream failure reaches the caller as it is', async () => {
        expect.assertions(2);

        vi.spyOn(api, 'impact').mockRejectedValue(new GatewayTimeout('External API KNOWLEDGE_BASE_API did not respond in time.'));

        const result = await callTool('impact', { ids: [DOCUMENT.externalId] });

        expect(result.isError).toBe(true);
        expect(JSON.stringify(result.content)).toContain('did not respond in time');
    });

    const GRAPH = {
        nodes: [
            { id: 'kb:development/a.md', kind: 'doc', kb: 'development', docId: 'a.md', title: 'A', in: 2, out: 0, external: 0 },
            { id: 'kb:development/b.md', kind: 'doc', kb: 'development', docId: 'b.md', title: null, in: 0, out: 1, external: 0 },
            { id: 'kb:development/c.md', kind: 'doc', kb: 'development', docId: 'c.md', title: 'C', in: 0, out: 0, external: 1 },
            { id: 'kb:development/gone.md', kind: 'missing', kb: 'development', docId: 'gone.md', reason: 'missing' },
            { id: 'kb:personal', kind: 'hidden', kb: 'personal' }
        ],
        links: [
            { source: 'kb:development/b.md', target: 'kb:development/a.md', count: 1 },
            { source: 'kb:development/b.md', target: 'kb:development/gone.md', count: 2 }
        ],
        orphans: ['kb:development/c.md'],
        hubs: [{ id: 'kb:development/a.md', in: 2 }]
    };

    it.each([
        ['orphans', undefined, { documents: [{ id: 'c.md', title: 'C' }], dead: [] }],
        ['orphans', 'incoming', { documents: [{ id: 'b.md', title: null }, { id: 'c.md', title: 'C' }], dead: [] }],
        ['orphans', 'outgoing', { documents: [{ id: 'a.md', title: 'A' }, { id: 'c.md', title: 'C' }], dead: [] }],
        ['hubs', undefined, { documents: [{ id: 'a.md', title: 'A' }], dead: [] }],
        ['dead', undefined, { documents: [], dead: [{ source: 'b.md', target: 'kb:development/gone.md', reason: 'missing' }] }]
    ])('link_audit: %s (%s) lists only, in the endpoint\'s knowledge base, never nodes or links', async (kind, mode, expected) => {
        expect.assertions(3);

        const graph = vi.spyOn(api, 'graph').mockResolvedValue(Serializer.deserialize(GRAPH, DocumentsGraphResponseDTO));

        const result = await callTool('link_audit', { kind, mode, kb: 'home' });

        expect(graph).toHaveBeenCalledWith(expect.objectContaining({ kb: 'development' }));
        expect(result.isError).toBeUndefined();
        expect(result.structuredContent).toEqual({ kind, ...expected });
    });

    it('link_audit: a knowledge base the API cannot find says so', async () => {
        expect.assertions(2);

        vi.spyOn(api, 'graph').mockRejectedValue(upstream(404, { name: 'NOT_FOUND', message: 'Not found.' }));

        const result = await callTool('link_audit', { kind: 'hubs' });

        expect(result.isError).toBe(true);
        expect(JSON.stringify(result.content)).toContain('not indexed yet');
    });

    it('link_audit: any other upstream failure reaches the caller as it is', async () => {
        expect.assertions(2);

        vi.spyOn(api, 'graph').mockRejectedValue(new GatewayTimeout('External API KNOWLEDGE_BASE_API did not respond in time.'));

        const result = await callTool('link_audit', { kind: 'dead' });

        expect(result.isError).toBe(true);
        expect(JSON.stringify(result.content)).toContain('did not respond in time');
    });

    it('link_audit: a caller holding only the editor role is refused before the API is called', async () => {
        expect.assertions(2);

        const graph = vi.spyOn(api, 'graph');

        await signInWith([TEST_ROLES.EDITOR]);

        await expect(send('tools/call', { name: 'link_audit', arguments: { kind: 'hubs' } })).resolves.toEqual(expect.objectContaining({ error: { code: -32602, message: 'Tool link_audit not found' } }));
        expect(graph).not.toHaveBeenCalled();
    });

    it('search: a filter that is not key:value is reported as the caller\'s mistake, not as the API failing', async () => {
        expect.assertions(2);

        // As http-provider reports knowledge-base-api's 400 `Invalid filter "area"; expected key:value.`
        const upstream = Object.assign(new Error('Request failed with status code 400'), { isAxiosError: true, response: { status: 400 } });

        vi.spyOn(api, 'search').mockRejectedValue(new BadGateway('External API KNOWLEDGE_BASE_API responded with 400.', upstream));

        const result = await callTool('search', { query: 'q', filter: 'area' });

        expect(result.isError).toBe(true);
        expect(JSON.stringify(result.content)).toContain('filter');
    });

    it.each([
        ['ids and titles only', {}, {}],
        ['with `metadata: true` the rest too', { metadata: true }, { version: 'c1', url: null, metadata: { type: 'gotcha' }, computed: { area: 'notes' } }]
    ])('list: one page of the endpoint\'s knowledge base, ids under `id`, with the cursor to the next page: %s', async (_, input, rest) => {
        expect.assertions(3);

        const list = vi.spyOn(api, 'list').mockResolvedValue(Serializer.deserialize({
            documents: [{ kb: 'development', path: DOCUMENT.externalId, title: 'A note', version: 'c1', url: null, metadata: DOCUMENT.metadata, computed: DOCUMENT.computed }],
            nextCursor: 'next-page'
        }, DocumentListResponseDTO));

        const result = await callTool('list', { filter: 'area:notes', prefix: 'notes/', cursor: 'this-page', limit: 1, ...input });

        expect(result.isError).toBeUndefined();
        expect(list).toHaveBeenCalledWith(expect.objectContaining({ kb: 'development', filter: 'area:notes', prefix: 'notes/', cursor: 'this-page', limit: 1 }));
        expect(result.structuredContent).toEqual({ documents: [{ id: DOCUMENT.externalId, title: 'A note', ...rest }], nextCursor: 'next-page' });
    });

    it('list: the last page has a null nextCursor, which the output schema accepts, and a caller cannot name another knowledge base', async () => {
        expect.assertions(3);

        const list = vi.spyOn(api, 'list').mockResolvedValue(Serializer.deserialize({ documents: [], nextCursor: null }, DocumentListResponseDTO));

        const result = await callTool('list', { kb: 'home' });

        expect(result.isError).toBeUndefined();
        expect(result.structuredContent).toEqual({ documents: [], nextCursor: null });
        expect(list.mock.calls.map(([query]) => query.kb)).toEqual(['development']);
    });

    it('list: a bad filter or cursor is reported as the caller\'s mistake, not as the API failing', async () => {
        expect.assertions(2);

        vi.spyOn(api, 'list').mockRejectedValue(upstream(400, { name: 'BAD_REQUEST', message: 'Invalid cursor.' }));

        const result = await callTool('list', { cursor: 'made-up' });

        expect(result.isError).toBe(true);
        expect(JSON.stringify(result.content)).toContain('nextCursor');
    });

    it('list: a non-400 upstream failure reaches the caller as it is', async () => {
        expect.assertions(2);

        vi.spyOn(api, 'list').mockRejectedValue(new GatewayTimeout('External API KNOWLEDGE_BASE_API did not respond in time.'));

        const result = await callTool('list');

        expect(result.isError).toBe(true);
        expect(JSON.stringify(result.content)).toContain('did not respond in time');
    });

    it('read: an error that is no HTTP exception at all reaches the caller as it is', async () => {
        expect.assertions(2);

        vi.spyOn(api, 'document').mockRejectedValue(new TypeError('Cannot read properties of undefined'));

        const result = await callTool('read', { id: DOCUMENT.externalId });

        expect(result.isError).toBe(true);
        expect(JSON.stringify(result.content)).toContain('Cannot read properties of undefined');
    });

    it('read: any other upstream failure reaches the caller as it is', async () => {
        expect.assertions(2);

        vi.spyOn(api, 'document').mockRejectedValue(new GatewayTimeout('External API KNOWLEDGE_BASE_API did not respond in time.'));

        const result = await callTool('read', { id: DOCUMENT.externalId });

        expect(result.isError).toBe(true);
        expect(JSON.stringify(result.content)).toContain('did not respond in time');
    });
});

describe('Writing tools (integration, through MCP to a fake knowledge-base-api)', () => {
    /** What the fake API received, per call. */
    const received: { method: string | undefined; url: string | undefined; headers: IncomingHttpHeaders; body: Record<string, unknown> }[] = [];
    let upstreamServer: HttpServer;
    let callerToken: string;
    let refuseClient = false;

    // Authentik's token endpoint and knowledge-base-api in one, as KnowledgeBaseApiEndpoint.integration.spec does.
    beforeAll(async () => {
        upstreamServer = createServer((req, res) => {
            res.setHeader('content-type', 'application/json');

            if (req.url === '/token') {
                if (refuseClient) {
                    res.statusCode = 400;
                    res.end(JSON.stringify({ error: 'invalid_client', error_description: 'Client authentication failed.' }));

                    return;
                }

                res.end(JSON.stringify({ access_token: 'server-own-token', token_type: 'Bearer', expires_in: 600 }));

                return;
            }

            const chunks: Buffer[] = [];

            req.on('data', (chunk: Buffer) => chunks.push(chunk));
            req.on('end', () => {
                const body = JSON.parse(Buffer.concat(chunks).toString() || '{}') as Record<string, unknown>;

                received.push({ method: req.method, url: req.url, headers: req.headers, body });
                res.end(JSON.stringify({ id: body.id, version: 'b1', commit: 'c1' }));
            });
        });
        await new Promise<void>((resolve) => upstreamServer.listen(0, '127.0.0.1', resolve));

        const base = new URL(`http://127.0.0.1:${(upstreamServer.address() as AddressInfo).port}`);
        const original = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(ConfigService.prototype), 'config')!.get!;

        vi.spyOn(ConfigService.prototype, 'config', 'get').mockImplementation(function (this: ConfigService) {
            const value = original.call(this) as ConfigService['config'];
            const api = value.externalApis.KNOWLEDGE_BASE_API;

            if (api.auth?.strategy === 'token-exchange') {
                api.auth.request.url = new URL('/token', base).toString();
            }

            return { ...value, externalApis: { KNOWLEDGE_BASE_API: { ...api, baseURL: base.toString(), resilience: undefined } } };
        });
    });
    afterAll(async () => {
        vi.restoreAllMocks();
        await new Promise((resolve) => upstreamServer.close(resolve));
    });

    beforeEach(PlatformTest.bootstrap(Server, {
        mcp: McpSettings.build({ publicURL: TEST_PUBLIC_URL, mcpServers: TEST_SERVERS }, { version: '9.9.9' }, ObjectUtils.values(tools))
    }));
    beforeEach(async () => {
        callerToken = await TestTokens.user({ subject: 'radoslav', claims: { roles: [TEST_ROLES.READER, TEST_ROLES.EDITOR] } });
    });
    afterEach(PlatformTest.reset);
    afterEach(() => {
        received.length = 0;
    });

    const callTool = (name: string, args: object): Promise<SuperTest.Response> => SuperTest(PlatformTest.callback()).post('/development').set(MCP_HEADERS)
        .set('Authorization', `Bearer ${callerToken}`)
        .send({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } });

    it('calls the API with the server\'s own token, never the caller\'s, naming the token\'s user in On-Behalf-Of', async () => {
        expect.assertions(5);

        const response = await callTool('write', { id: 'users/jdoe/a/b.md', content: '# B' });

        expect(response.body.result.isError).toBeUndefined();
        expect(received.map(({ method, url }) => `${method} ${url}`)).toEqual(['PUT /documents']);
        expect(received[0].headers.authorization).toBe('Bearer server-own-token');
        expect(received[0].headers['on-behalf-of']).toBe('radoslav');
        expect(JSON.stringify(received)).not.toContain(callerToken);
    });

    it('write then delete a nested path under the content root, each one request to the API in the endpoint\'s knowledge base', async () => {
        expect.assertions(4);

        const written = (await callTool('write', { id: 'users/jdoe/a/b.md', content: '---\ntype: note\n---\n# B\n' })).body.result;
        const deleted = (await callTool('delete', { id: 'users/jdoe/a/b.md', version: written.structuredContent.version, reason: 'a test' })).body.result;

        expect(written.structuredContent).toEqual({ id: 'users/jdoe/a/b.md', version: 'b1', commit: 'c1' });
        expect(deleted.structuredContent).toEqual({ id: 'users/jdoe/a/b.md', commit: 'c1' });
        expect(received.map(({ method, url }) => `${method} ${url}`)).toEqual(['PUT /documents', 'DELETE /documents']);
        expect(received.map(({ body }) => body)).toEqual([
            { kb: 'development', id: 'users/jdoe/a/b.md', content: '---\ntype: note\n---\n# B\n' },
            { kb: 'development', id: 'users/jdoe/a/b.md', version: 'b1', reason: 'a test' }
        ]);
    });

    it('a token endpoint refusing the server\'s own client is not reported as the caller\'s bad input', async () => {
        expect.assertions(3);

        refuseClient = true;

        const search = (await callTool('search', { query: 'pods' })).body.result;
        const written = (await callTool('write', { id: 'users/jdoe/a/b.md', content: '# B' })).body.result;

        refuseClient = false;

        expect(search.isError).toBe(true);
        expect(JSON.stringify(search.content)).not.toContain('check `filter`');
        expect(written.structuredContent.status_code).not.toBe(400);
    });
});
