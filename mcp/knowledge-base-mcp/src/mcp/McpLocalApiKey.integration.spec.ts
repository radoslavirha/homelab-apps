import { createServer, type IncomingHttpHeaders, type Server as HttpServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { ObjectUtils } from '@radoslavirha/utils';
import { PlatformTest } from '@tsed/platform-http/testing';
import SuperTest from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { Server } from '../Server.js';
import { ConfigService } from '../services/ConfigService.js';
import { TEST_KEY_SERVER, TEST_KEYS, TEST_PUBLIC_URL } from '../test/fixtures.js';
import * as tools from '../tools/index.js';
import { McpSettings } from './McpSettings.js';

type Api = ConfigService['config']['externalApis']['KNOWLEDGE_BASE_API'];

const MCP_HEADERS = { Accept: 'application/json, text/event-stream', 'Content-Type': 'application/json' };
const DOCUMENT = { id: 'notes/a-gotcha.md', content: '# A gotcha' };
const MCP_SERVERS = [TEST_KEY_SERVER];
/** This server's own key to knowledge-base-api. */
const UPSTREAM_KEY = 'test-key-knowledge-base-mcp';

/**
 * The pairing for a deployment with no IdP: an MCP endpoint of type `local-api-key`, the upstream called
 * with http-provider's `api-key` strategy (knowledge-base-api played by a fake that records what it
 * receives).
 */
describe('local-api-key MCP endpoint (integration)', () => {
    const upstream: { url: string; headers: IncomingHttpHeaders }[] = [];
    let fake: HttpServer;
    let request: SuperTest.Agent;
    let id = 0;

    /** One JSON-RPC call, with `key` as the bearer token when given; resolves to the whole response. */
    const call = (key: string | undefined, method: string, params?: object): SuperTest.Test =>
        request.post('/keys')
            .set({ ...MCP_HEADERS, ...(key ? { Authorization: `Bearer ${key}` } : {}) })
            .send({ jsonrpc: '2.0', id: ++id, method, params });
    const write = (key: string): SuperTest.Test => call(key, 'tools/call', { name: 'write', arguments: DOCUMENT });

    beforeAll(async () => {
        fake = createServer((incoming, response) => {
            incoming.resume();
            incoming.on('end', () => {
                upstream.push({ url: incoming.url ?? '', headers: incoming.headers });
                response.writeHead(200, { 'content-type': 'application/json' });
                response.end(JSON.stringify({ id: DOCUMENT.id, version: 'b1', commit: 'c1' }));
            });
        });
        await new Promise<void>((resolve) => fake.listen(0, '127.0.0.1', resolve));

        const baseURL = `http://127.0.0.1:${(fake.address() as AddressInfo).port}`;
        const original = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(ConfigService.prototype), 'config')!.get!;

        vi.spyOn(ConfigService.prototype, 'config', 'get').mockImplementation(function (this: ConfigService) {
            const value = original.call(this) as ConfigService['config'];
            // http-provider's `api-key` strategy; its enum is not re-exported by tsed-http-provider.
            const auth = { strategy: 'api-key', key: { source: 'value', value: UPSTREAM_KEY } } as Api['auth'];
            const api: Api = { ...value.externalApis.KNOWLEDGE_BASE_API, baseURL, auth, resilience: undefined };

            return { ...value, mcpServers: MCP_SERVERS, externalApis: { KNOWLEDGE_BASE_API: api } };
        });
    });
    afterAll(async () => {
        vi.restoreAllMocks();
        await new Promise((resolve) => fake.close(resolve));
    });

    beforeEach(PlatformTest.bootstrap(Server, {
        mcp: McpSettings.build({ publicURL: TEST_PUBLIC_URL, mcpServers: MCP_SERVERS }, { version: '9.9.9' }, ObjectUtils.values(tools))
    }));
    beforeEach(() => {
        request = SuperTest.agent(PlatformTest.callback());
        upstream.length = 0;
    });
    afterEach(PlatformTest.reset);

    const listedNames = (response: SuperTest.Response): string[] => (response.body.result.tools as { name: string }[]).map(({ name }) => name).sort();

    it.each([['no key', undefined], ['a key no user has', 'not-a-key']])('answers %s with a 401 carrying no OAuth challenge', async (_, key) => {
        expect.assertions(2);

        const response = await call(key, 'tools/list');

        expect(response.status).toBe(401);
        expect(response.headers['www-authenticate']).toBeUndefined();
    });

    it('serves no Protected Resource Metadata: there is no authorization server to point at', async () => {
        expect.assertions(1);

        expect((await request.get('/.well-known/oauth-protected-resource/keys')).status).toBe(404);
    });

    it('lists the tools by the user\'s own roles', async () => {
        expect.assertions(2);

        expect(listedNames(await call(TEST_KEYS.jdoe, 'tools/list'))).toEqual(['conventions', 'delete', 'impact', 'link_audit', 'links', 'list', 'read', 'search', 'write']);
        expect(listedNames(await call(TEST_KEYS.viewer, 'tools/list'))).toEqual(['conventions', 'impact', 'link_audit', 'links', 'list', 'read', 'search']);
    });

    it('answers a user holding none of the endpoint\'s roles with a 403', async () => {
        expect.assertions(1);

        expect((await call(TEST_KEYS.stranger, 'tools/list')).status).toBe(403);
    });

    it('writes on behalf of the user, with its own key upstream and never the user\'s', async () => {
        expect.assertions(3);

        const response = await write(TEST_KEYS.jdoe);
        const sent = upstream.find(({ url }) => url === '/documents');

        expect(response.body.result.isError).toBeUndefined();
        expect(sent?.headers['on-behalf-of']).toBe('jdoe');
        expect(sent?.headers.authorization).toBe(`Bearer ${UPSTREAM_KEY}`);
    });

    it('refuses a tool needing EDITOR to a reader, before the API is called', async () => {
        expect.assertions(2);

        const response = await write(TEST_KEYS.viewer);

        expect(response.body.error).toEqual({ code: -32602, message: 'Tool write not found' });
        expect(upstream).toEqual([]);
    });
});
