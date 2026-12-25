import { createHash } from 'node:crypto';
import { PlatformTest } from '@tsed/platform-http/testing';
import type SuperTest from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TestServers, type WritableServer } from '../test/TestServers.js';
import { TestTokens } from '../test/TestTokens.js';
import { API_ROLES, DEVELOPMENT_ROLES } from '../test/roles.js';

describe('SkillsController (integration)', () => {
    const SKILL = '---\nname: writing-specs\ndescription: When to write a spec.\nallowed-tools: [read, write]\nmetadata:\n  version: "2"\n---\n\n# Writing specs\n';
    const LAYOUT = '# Layout\n';

    let server: WritableServer;

    const digest = (content: string): string => `sha256:${createHash('sha256').update(content).digest('hex')}`;

    const get = async (path: string, query: Record<string, string>, token?: string): Promise<SuperTest.Response> =>
        server.request.get(path).query(query).set('Authorization', `Bearer ${token ?? await TestTokens.reader()}`);

    /** A knowledge base that keeps one skill, in a folder its kb.yaml names. */
    const seedSkill = (): void => {
        server.github.seed('kb.yaml', 'id: development\nskillsPath: content/.agents/skills/\n');
        server.github.seed('content/.agents/skills/writing-specs/SKILL.md', SKILL);
        server.github.seed('content/.agents/skills/writing-specs/layout.md', LAYOUT);
    };

    beforeEach(async () => {
        server = await TestServers.writable();
    });
    afterEach(PlatformTest.reset);
    afterEach(() => vi.restoreAllMocks());

    it('lists the skills of the folder kb.yaml names, each header as written', async () => {
        expect.assertions(2);

        seedSkill();

        const response = await get('/skills', { kb: 'development' });

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
            kb: 'development',
            revision: expect.any(String),
            skills: [{
                path: 'writing-specs',
                name: 'writing-specs',
                description: 'When to write a spec.',
                frontmatter: { name: 'writing-specs', description: 'When to write a spec.', 'allowed-tools': ['read', 'write'], metadata: { version: '2' } },
                resources: [
                    { path: 'writing-specs/layout.md', size: LAYOUT.length, digest: digest(LAYOUT) },
                    { path: 'writing-specs/SKILL.md', size: SKILL.length, digest: digest(SKILL) }
                ]
            }]
        });
    });

    it('answers an empty list when the knowledge base names no skills folder', async () => {
        expect.assertions(2);

        const response = await get('/skills', { kb: 'development' });

        expect(response.status).toBe(200);
        expect(response.body.skills).toEqual([]);
    });

    it('returns a listed file as text', async () => {
        expect.assertions(2);

        seedSkill();

        const response = await get('/skills/file', { kb: 'development', path: 'writing-specs/layout.md' });

        expect(response.status).toBe(200);
        expect(response.body).toEqual({
            kb: 'development',
            revision: expect.any(String),
            path: 'writing-specs/layout.md',
            size: LAYOUT.length,
            digest: digest(LAYOUT),
            text: LAYOUT,
            blob: null
        });
    });

    it('answers 404 for a path that is no skill\'s file, and 400 without one', async () => {
        expect.assertions(3);

        seedSkill();

        expect((await get('/skills/file', { kb: 'development', path: '../../../kb.yaml' })).status).toBe(404);
        expect((await get('/skills/file', { kb: 'development', path: 'content/.agents/skills/writing-specs/SKILL.md' })).status).toBe(404);
        expect((await get('/skills/file', { kb: 'development' })).status).toBe(400);
    });

    it('answers 404 for a knowledge base the caller cannot read, and 400 without one', async () => {
        expect.assertions(2);

        expect((await get('/skills', { kb: 'home' })).status).toBe(404);
        expect((await get('/skills', {})).status).toBe(400);
    });

    it('refuses without a credential (401), a caller holding no level in it (404), and one without READER (403)', async () => {
        expect.assertions(3);

        expect((await server.request.get('/skills').query({ kb: 'development' })).status).toBe(401);
        expect((await get('/skills', { kb: 'development' }, await TestTokens.noRole())).status).toBe(404);
        expect((await get('/skills', { kb: 'development' }, await TestTokens.with(DEVELOPMENT_ROLES.EDITOR))).status).toBe(403);
    });

    it('refuses to write a skill through the documents routes', async () => {
        expect.assertions(3);

        seedSkill();

        const response = await server.request.put('/documents')
            .set('Authorization', `Bearer ${await TestTokens.service(API_ROLES.READER, API_ROLES.EDITOR)}`)
            .set('On-Behalf-Of', 'akadmin')
            .send({ kb: 'development', id: 'content/.agents/skills/writing-specs/SKILL.md', content: SKILL });

        expect(response.status).toBe(400);
        expect(response.body.message).toContain('skills');
        expect(server.github.commits).toEqual([]);
    });
});
