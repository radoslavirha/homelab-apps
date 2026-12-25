import { runInContext } from '@tsed/di';
import { Forbidden, InternalServerError } from '@tsed/exceptions';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KnowledgeBaseRole } from '../models/config/KnowledgeBaseRole.enum.js';
import { DEFAULT_SEARCH_CONFIG, McpSearchConfigSchema } from '../models/config/McpSearchConfig.js';
import { TEST_LOXONE_ROLES, TEST_OPEN_ROLES, TEST_OPEN_SERVER, TEST_ROLES } from '../test/fixtures.js';
import { ConfigService } from './ConfigService.js';
import { McpEndpointService } from './McpEndpointService.js';

/**
 * A request to `url` being handled, as platform-mcp's dispatch runs the tool inside it: the
 * verified caller, if any, on `req.auth` as platform-mcp parks it.
 */
const onRequestTo = <T>(url: string, fn: () => T, roles?: string[]): Promise<T> => {
    const auth = roles === undefined ? undefined : { extra: { principal: { subject: 's', kind: 'human', roles, issuer: 'https://issuer.test/' } } };
    const ctx = PlatformTest.createRequestContext({ event: { request: PlatformTest.createRequest({ url, originalUrl: url, auth }), response: PlatformTest.createResponse() } });

    return runInContext(ctx, fn);
};

describe('McpEndpointService', () => {
    let endpoint: McpEndpointService;

    // config/test.json: DEVELOPMENT_KB at /development serves `development`.
    beforeEach(PlatformTest.create);
    beforeEach(() => {
        endpoint = PlatformTest.get<McpEndpointService>(McpEndpointService);
    });
    afterEach(PlatformTest.reset);
    afterEach(() => vi.restoreAllMocks());

    it('lists the knowledge bases whose reader role the caller holds, whichever endpoint it called', async () => {
        expect.assertions(3);

        await expect(onRequestTo('/development', () => endpoint.readableKnowledgeBases(), [TEST_ROLES.READER])).resolves.toEqual(['development']);
        await expect(onRequestTo('/development', () => endpoint.readableKnowledgeBases(), [TEST_ROLES.READER, TEST_LOXONE_ROLES.READER])).resolves.toEqual(['development', 'loxone']);
        await expect(onRequestTo('/development', () => endpoint.readableKnowledgeBases(), [TEST_LOXONE_ROLES.EDITOR])).resolves.toEqual([]);
    });

    it('lists no knowledge base for a request no one has authenticated', async () => {
        expect.assertions(1);

        await expect(onRequestTo('/development', () => endpoint.readableKnowledgeBases())).resolves.toEqual([]);
    });

    it('gives the knowledge base of the endpoint the request came in on', async () => {
        expect.assertions(1);

        await expect(onRequestTo('/development', () => endpoint.knowledgeBase())).resolves.toBe('development');
    });

    it('matches the path whatever the query string or a trailing slash Express also routes', async () => {
        expect.assertions(2);

        await expect(onRequestTo('/development?x=1', () => endpoint.knowledgeBase())).resolves.toBe('development');
        await expect(onRequestTo('/development/', () => endpoint.knowledgeBase())).resolves.toBe('development');
    });

    it('matches the path whatever its case, as Express routes it', async () => {
        expect.assertions(1);

        await expect(onRequestTo('/Development', () => endpoint.knowledgeBase())).resolves.toBe('development');
    });

    it('refuses a path no endpoint is mounted at, rather than guessing a knowledge base', async () => {
        expect.assertions(2);

        await expect(onRequestTo('/home', () => endpoint.knowledgeBase())).rejects.toThrow(new InternalServerError('No MCP endpoint is mounted at /home.'));
        await expect(onRequestTo('/', () => endpoint.knowledgeBase())).rejects.toThrow(new InternalServerError('No MCP endpoint is mounted at /.'));
    });

    describe('searchConfig', () => {
        it('gives the defaults to an endpoint without a `search` block', async () => {
            expect.assertions(1);

            await expect(onRequestTo('/development', () => endpoint.searchConfig())).resolves.toEqual(DEFAULT_SEARCH_CONFIG);
        });

        it('fills what a partial `search` block leaves out with the defaults, as the config is loaded', async () => {
            expect.assertions(1);

            // config/test.json: the `/loxone` endpoint sets only `model`.
            await expect(onRequestTo('/loxone', () => endpoint.searchConfig())).resolves.toEqual({ ...DEFAULT_SEARCH_CONFIG, model: 'test-model' });
        });

        it('gives each endpoint its own settings, by the path the request came in on', async () => {
            expect.assertions(2);

            const configService = PlatformTest.get<ConfigService>(ConfigService);
            const search = McpSearchConfigSchema.parse({ maxLimit: 50, model: 'qwen3-embedding:0.6b', weights: { fullText: 0.3 } });

            vi.spyOn(configService, 'config', 'get').mockReturnValue({ ...configService.config, mcpServers: [...configService.config.mcpServers, { ...configService.config.mcpServers[0], name: 'qwen-server', path: '/qwen', search }] });

            await expect(onRequestTo('/qwen', () => endpoint.searchConfig())).resolves.toEqual(search);
            await expect(onRequestTo('/development', () => endpoint.searchConfig())).resolves.toEqual(DEFAULT_SEARCH_CONFIG);
        });
    });

    describe('requireRole', () => {
        it('lets through a caller holding the endpoint\'s role for the level', async () => {
            expect.assertions(2);

            await expect(onRequestTo('/development', () => endpoint.requireRole(KnowledgeBaseRole.Reader), [TEST_ROLES.READER])).resolves.toBeUndefined();
            await expect(onRequestTo('/development', () => endpoint.requireRole(KnowledgeBaseRole.Editor), [TEST_ROLES.READER, TEST_ROLES.EDITOR])).resolves.toBeUndefined();
        });

        it('refuses a caller below the level, naming no role: exact strings, no hierarchy', async () => {
            expect.assertions(2);

            await expect(onRequestTo('/development', () => endpoint.requireRole(KnowledgeBaseRole.Editor), [TEST_ROLES.READER])).rejects.toThrow(new Forbidden('Insufficient permissions.'));
            await expect(onRequestTo('/development', () => endpoint.requireRole(KnowledgeBaseRole.Reader), ['kb-home.reader'])).rejects.toThrow(new Forbidden('Insufficient permissions.'));
        });

        it('refuses a level an unauthenticated endpoint does not map, whatever the caller holds', async () => {
            expect.assertions(2);

            const configService = PlatformTest.get<ConfigService>(ConfigService);
            const readOnly = { ...TEST_OPEN_SERVER, auth: { ...TEST_OPEN_SERVER.auth, roles: { READER: TEST_OPEN_SERVER.auth.roles.READER } } };

            vi.spyOn(configService, 'config', 'get').mockReturnValue({ ...configService.config, mcpServers: [readOnly] });
            const roles = [TEST_OPEN_ROLES.READER, TEST_OPEN_ROLES.EDITOR];

            await expect(onRequestTo('/open', () => endpoint.requireRole(KnowledgeBaseRole.Reader), roles)).resolves.toBeUndefined();
            await expect(onRequestTo('/open', () => endpoint.requireRole(KnowledgeBaseRole.Editor), roles)).rejects.toThrow(new Forbidden('Insufficient permissions.'));
        });

        it('refuses a request nobody was verified on', async () => {
            expect.assertions(1);

            await expect(onRequestTo('/development', () => endpoint.requireRole(KnowledgeBaseRole.Reader))).rejects.toThrow(new Forbidden('Insufficient permissions.'));
        });
    });

    describe('holdsRole', () => {
        it('answers by the same rule as requireRole: the endpoint\'s exact role for the level', async () => {
            expect.assertions(4);

            await expect(onRequestTo('/development', () => endpoint.holdsRole(KnowledgeBaseRole.Reader), [TEST_ROLES.READER])).resolves.toBe(true);
            await expect(onRequestTo('/development', () => endpoint.holdsRole(KnowledgeBaseRole.Editor), [TEST_ROLES.READER])).resolves.toBe(false);
            await expect(onRequestTo('/development', () => endpoint.holdsRole(KnowledgeBaseRole.Reader), [TEST_ROLES.EDITOR])).resolves.toBe(false);
            await expect(onRequestTo('/development', () => endpoint.holdsRole(KnowledgeBaseRole.Editor), [TEST_ROLES.READER, TEST_ROLES.EDITOR])).resolves.toBe(true);
        });

        it('is false for a request nobody was verified on', async () => {
            expect.assertions(1);

            await expect(onRequestTo('/development', () => endpoint.holdsRole(KnowledgeBaseRole.Reader))).resolves.toBe(false);
        });
    });

    describe('username', () => {
        it('is the subject of the verified token', async () => {
            expect.assertions(1);

            await expect(onRequestTo('/development', () => endpoint.username(), [TEST_ROLES.EDITOR])).resolves.toBe('s');
        });

        it('refuses a request nobody was verified on: a write is never made for nobody', async () => {
            expect.assertions(1);

            await expect(onRequestTo('/development', () => endpoint.username())).rejects.toThrow(new Forbidden('Insufficient permissions.'));
        });
    });

    it('refuses outside a request: there is no endpoint to take the knowledge base from', () => {
        expect(() => endpoint.knowledgeBase()).toThrow(new InternalServerError('No MCP request is being handled.'));
    });
});
