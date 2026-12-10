import { PlatformTest } from '@tsed/platform-http/testing';
import type SuperTest from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfigService } from '../services/ConfigService.js';
import type { FakeSourceAdapterFactory } from '../test/FakeSourceAdapterFactory.js';
import { TestServers } from '../test/TestServers.js';
import { TestTokens } from '../test/TestTokens.js';
import { API_ROLES, DEVELOPMENT_ROLES } from '../test/roles.js';

describe('KnowledgeBasesController (integration)', () => {
    let request: SuperTest.Agent;
    let sources: FakeSourceAdapterFactory;

    const get = async (token: string): Promise<SuperTest.Response> =>
        request.get('/knowledge-bases').set('Authorization', `Bearer ${token}`);

    beforeEach(async () => {
        ({ request, sources } = await TestServers.indexed());
    });
    afterEach(PlatformTest.reset);
    afterEach(() => vi.restoreAllMocks());

    it('lists a readable knowledge base with its link id, the caller\'s level, roots and repository', async () => {
        expect.assertions(2);

        const response = await get(await TestTokens.reader());

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
            knowledgeBases: [{
                id: 'development',
                linkId: 'development',
                level: 'READER',
                repository: 'someone/kb',
                branch: 'main',
                contentRoot: 'content/',
                mirrorRoot: 'mirror/',
                webUrl: 'https://github.test/someone/kb'
            }]
        });
    });

    it('gives the highest level the caller holds, and leaves out a knowledge base it may not read', async () => {
        expect.assertions(1);

        const configService = PlatformTest.get<ConfigService>(ConfigService);
        const { config } = configService;
        const [development] = config.knowledgeBases;

        vi.spyOn(configService, 'config', 'get').mockReturnValue({
            ...config,
            knowledgeBases: [development, { ...development, id: 'other', roles: { READER: ['x'], EDITOR: [API_ROLES.EDITOR], ADMIN: ['x'] } }]
        });

        const response = await get(await TestTokens.with(DEVELOPMENT_ROLES.READER, DEVELOPMENT_ROLES.ADMIN, API_ROLES.EDITOR));

        expect(response.body.knowledgeBases.map((kb: { id: string; level: string }) => [kb.id, kb.level])).toEqual([['development', 'ADMIN']]);
    });

    it('answers 503 when no readable knowledge base declares a valid id', async () => {
        expect.assertions(1);

        sources.adapter.kbYaml = null;

        expect((await get(await TestTokens.reader())).status).toBe(503);
    });

    it('answers 401 without a token and 403 to a caller that may read no knowledge base', async () => {
        expect.assertions(2);

        expect((await request.get('/knowledge-bases')).status).toBe(401);
        expect((await get(await TestTokens.noRole())).status).toBe(403);
    });
});
