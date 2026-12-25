import { PlatformTest } from '@tsed/platform-http/testing';
import type SuperTest from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfigService } from '../services/ConfigService.js';
import { TestServers, type WritableServer } from '../test/TestServers.js';
import { FakeGitHubEndpoint } from '../test/FakeGitHubEndpoint.js';
import { TestTokens } from '../test/TestTokens.js';
import { DEVELOPMENT_ROLES } from '../test/roles.js';

describe('ConventionsController (integration)', () => {
    const README = '# Development KB\n\n## Notes\n\nOne decision per file.\n';

    let server: WritableServer;

    const get = async (query: Record<string, string>, token?: string): Promise<SuperTest.Response> =>
        server.request.get('/conventions').query(query).set('Authorization', `Bearer ${token ?? await TestTokens.reader()}`);

    beforeEach(async () => {
        server = await TestServers.writable();
    });
    afterEach(PlatformTest.reset);
    afterEach(() => vi.restoreAllMocks());

    it('returns the configured file as the source holds it now, though it is not indexed', async () => {
        expect.assertions(2);

        server.github.seed('README.md', README);

        const response = await get({ kb: 'development' });

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ kb: 'development', id: 'development', path: 'README.md', markdown: README, version: FakeGitHubEndpoint.blobSha(README) });
    });

    it('answers 200 with nulls when the knowledge base names no conventions file', async () => {
        expect.assertions(2);

        const configService = PlatformTest.get<ConfigService>(ConfigService);
        const config = configService.config;

        vi.spyOn(configService, 'config', 'get').mockReturnValue({
            ...config,
            knowledgeBases: config.knowledgeBases.map((kb) => ({ ...kb, conventionsPath: undefined }))
        });

        const response = await get({ kb: 'development' });

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ kb: 'development', id: 'development', path: null, markdown: null, version: null });
    });

    it('answers 503 naming the knowledge base and kb.yaml when it declares no valid id', async () => {
        expect.assertions(2);

        server.github.seed('kb.yaml', 'id: Not Valid\n');

        const response = await get({ kb: 'development' });

        expect(response.status).toBe(503);
        expect(response.body.message).toBe('Knowledge base development is not served: no valid id in kb.yaml at its source root.');
    });

    it('returns the file the conventionsPath of kb.yaml names, not the configured one', async () => {
        expect.assertions(2);

        const declared = '# Declared conventions\n';

        server.github.seed('kb.yaml', 'id: development\nlayout: OKF\nconventionsPath: docs/conventions.md\n');
        server.github.seed('README.md', README);
        server.github.seed('docs/conventions.md', declared);

        const response = await get({ kb: 'development' });

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ kb: 'development', id: 'development', path: 'docs/conventions.md', markdown: declared, version: FakeGitHubEndpoint.blobSha(declared) });
    });

    it('answers 503 naming the knowledge base when kb.yaml declares an unknown layout', async () => {
        expect.assertions(2);

        server.github.seed('kb.yaml', 'id: development\nlayout: NOPE\n');

        const response = await get({ kb: 'development' });

        expect(response.status).toBe(503);
        expect(response.body.message).toBe('Knowledge base development is not served: its settings could not be resolved.');
    });

    it('answers 500 when the named file is missing from the source', async () => {
        expect.assertions(2);

        const response = await get({ kb: 'development' });

        expect(response.status).toBe(500);
        expect(response.body.message).toContain('README.md');
    });

    it('answers 404 for a knowledge base the caller cannot read, and 400 without one', async () => {
        expect.assertions(2);

        expect((await get({ kb: 'home' })).status).toBe(404);
        expect((await get({})).status).toBe(400);
    });

    it('refuses without a credential (401), a caller holding no level in it as if it did not exist (404), and one without READER (403)', async () => {
        expect.assertions(3);

        expect((await server.request.get('/conventions').query({ kb: 'development' })).status).toBe(401);
        expect((await get({ kb: 'development' }, await TestTokens.noRole())).status).toBe(404);
        expect((await get({ kb: 'development' }, await TestTokens.with(DEVELOPMENT_ROLES.EDITOR))).status).toBe(403);
    });

    it('serves a caller holding only this knowledge base\'s reader role', async () => {
        expect.assertions(1);

        server.github.seed('README.md', README);

        expect((await get({ kb: 'development' }, await TestTokens.with(DEVELOPMENT_ROLES.READER))).status).toBe(200);
    });
});
