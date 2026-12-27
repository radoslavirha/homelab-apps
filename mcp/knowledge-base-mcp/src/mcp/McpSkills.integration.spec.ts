import { Serializer } from '@radoslavirha/tsed-common';
import { ObjectUtils } from '@radoslavirha/utils';
import { PlatformTest } from '@tsed/platform-http/testing';
import SuperTest from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SkillFileResponseDTO } from '../endpoints/knowledge-base-api/dto/SkillFileResponseDTO.js';
import { SkillsResponseDTO } from '../endpoints/knowledge-base-api/dto/SkillsResponseDTO.js';
import { KnowledgeBaseApiEndpoint } from '../endpoints/knowledge-base-api/KnowledgeBaseApiEndpoint.js';
import { Server } from '../Server.js';
import { TEST_PUBLIC_URL, TEST_SERVERS } from '../test/fixtures.js';
import { TestTokens } from '../test/TestTokens.js';
import * as tools from '../tools/index.js';
import { McpSettings } from './McpSettings.js';

const MCP_HEADERS = { Accept: 'application/json, text/event-stream', 'Content-Type': 'application/json' };
const API = { description: 'Test description', version: '9.9.9' };
const MCP = McpSettings.build({ publicURL: TEST_PUBLIC_URL, mcpServers: TEST_SERVERS }, API, ObjectUtils.values(tools));

const DIGEST = 'sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';

const SKILLS = Serializer.deserialize({
    kb: 'development',
    revision: 'r1',
    skills: [{
        path: 'writing-specs',
        name: 'writing-specs',
        description: 'How to write a spec.',
        frontmatter: { name: 'writing-specs', description: 'How to write a spec.' },
        resources: [{ path: 'writing-specs/SKILL.md', size: 6, digest: DIGEST }]
    }]
}, SkillsResponseDTO);

describe('skills over MCP (integration)', () => {
    let request: SuperTest.Agent;
    let skills: ReturnType<typeof vi.spyOn>;

    const call = async (method: string, params?: object, token?: string): Promise<SuperTest.Response> =>
        request.post('/development').set(MCP_HEADERS).set('Authorization', `Bearer ${token ?? await TestTokens.user()}`).send({ jsonrpc: '2.0', id: 1, method, params });

    const MODERN_META = { 'io.modelcontextprotocol/protocolVersion': '2026-07-28', 'io.modelcontextprotocol/clientInfo': { name: 'spec', version: '0' }, 'io.modelcontextprotocol/clientCapabilities': {} };
    const callModern = async (method: string, params: object = {}, token?: string): Promise<SuperTest.Response> =>
        request.post('/development').set(MCP_HEADERS).set('mcp-protocol-version', '2026-07-28').set('mcp-method', method)
            .set('mcp-name', (params as { uri?: string }).uri ?? '')
            .set('Authorization', `Bearer ${token ?? await TestTokens.user()}`).send({ jsonrpc: '2.0', id: 1, method, params: { ...params, _meta: MODERN_META } });

    beforeEach(PlatformTest.bootstrap(Server, { mcp: MCP }));
    beforeEach(() => {
        request = SuperTest.agent(PlatformTest.callback());
        const api = PlatformTest.get<KnowledgeBaseApiEndpoint>(KnowledgeBaseApiEndpoint);

        skills = vi.spyOn(api, 'skills').mockResolvedValue(SKILLS);
        vi.spyOn(api, 'skillFile').mockResolvedValue(Serializer.deserialize({
            kb: 'development',
            revision: 'r1',
            path: 'writing-specs/SKILL.md',
            size: 6,
            digest: DIGEST,
            text: '# Spec',
            blob: null
        }, SkillFileResponseDTO));
    });
    afterEach(PlatformTest.reset);
    afterEach(() => vi.restoreAllMocks());

    it('lists the skills of the endpoint\'s knowledge base', async () => {
        expect.assertions(3);

        const response = await call('skills/list');

        expect(response.status).toBe(200);
        expect(response.body.result.skills).toEqual([expect.objectContaining({ uri: 'skill://writing-specs/SKILL.md', frontmatter: expect.objectContaining({ name: 'writing-specs' }) })]);
        expect(skills).toHaveBeenCalledWith(expect.objectContaining({ kb: 'development' }));
    });

    it('gets a skill by its URI', async () => {
        expect.assertions(2);

        const response = await call('skills/get', { uri: 'skill://writing-specs/SKILL.md' });

        expect(response.body.error).toBeUndefined();
        expect(response.body.result.skill.resources).toEqual([expect.objectContaining({ uri: 'skill://writing-specs/SKILL.md', digest: DIGEST })]);
    });

    it('reads a file the skill lists as a resource', async () => {
        expect.assertions(1);

        const response = await call('resources/read', { uri: 'skill://writing-specs/SKILL.md' });

        expect(response.body.result.contents).toEqual([expect.objectContaining({ uri: 'skill://writing-specs/SKILL.md', text: '# Spec' })]);
    });

    it('refuses a file no skill lists', async () => {
        expect.assertions(2);

        const response = await call('resources/read', { uri: 'skill://writing-specs/secret.md' });

        expect(response.body.result).toBeUndefined();
        expect(response.body.error).toBeDefined();
    });

    it('lists no skill for a caller without a role, with 403 as for any other call', async () => {
        expect.assertions(2);

        const response = await call('skills/list', undefined, await TestTokens.user({ claims: { roles: [] } }));

        expect(response.status).toBe(403);
        expect(skills).not.toHaveBeenCalled();
    });

    describe('on protocol 2026-07-28', () => {
        it('advertises the skills extension to server/discover', async () => {
            expect.assertions(2);

            const response = await callModern('server/discover');

            expect(response.status).toBe(200);
            expect(response.body.result.capabilities.extensions).toHaveProperty('io.modelcontextprotocol/skills');
        });

        it('lists and gets the skills', async () => {
            expect.assertions(3);

            const list = await callModern('skills/list');
            const got = await callModern('skills/get', { uri: 'skill://writing-specs/SKILL.md' });

            expect(list.body.result.skills).toEqual([expect.objectContaining({ uri: 'skill://writing-specs/SKILL.md' })]);
            expect(got.body.result.skill.resources).toEqual([expect.objectContaining({ digest: DIGEST })]);
            expect(skills).toHaveBeenCalledWith(expect.objectContaining({ kb: 'development' }));
        });

        it('reads a listed file and refuses an unlisted one', async () => {
            expect.assertions(2);

            const listed = await callModern('resources/read', { uri: 'skill://writing-specs/SKILL.md' });
            const unlisted = await callModern('resources/read', { uri: 'skill://writing-specs/secret.md' });

            expect(listed.body.result.contents).toEqual([expect.objectContaining({ text: '# Spec' })]);
            expect(unlisted.body.error).toBeDefined();
        });

        it('lists only the tools the caller\'s level allows', async () => {
            expect.assertions(1);

            const response = await callModern('tools/list');

            expect((response.body.result.tools as { name: string }[]).map(({ name }) => name).sort()).toEqual(['conventions', 'impact', 'link_audit', 'links', 'list', 'read', 'search']);
        });

        it('refuses a caller without a role with 403, and reads no skill', async () => {
            expect.assertions(2);

            const response = await callModern('skills/list', {}, await TestTokens.user({ claims: { roles: [] } }));

            expect(response.status).toBe(403);
            expect(skills).not.toHaveBeenCalled();
        });
    });
});
