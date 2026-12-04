import { PlatformTest } from '@tsed/platform-http/testing';
import type SuperTest from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TestServers, type WritableServer } from '../test/TestServers.js';
import { TestTokens } from '../test/TestTokens.js';
import { DEVELOPMENT_ROLES } from '../test/roles.js';

const DECISION = {
    kb: 'development',
    title: 'MongoDB stays on :latest',
    type: 'DECISION',
    context: 'Renovate kept proposing a digest pin.',
    decisionOrFact: 'The image stays on :latest.',
    alternativesRejected: ['A digest pin — every bump is a manual PR.'],
    howToApply: 'Do not pin it.',
    links: ['homelab:apps/mongodb/values.yaml'],
    repos: ['homelab'],
    date: '2026-10-20'
};

describe('NotesController (integration)', () => {
    let server: WritableServer;

    const post = async (body: object, token?: string): Promise<SuperTest.Response> => server.request
        .post('/notes')
        .set('Authorization', `Bearer ${token ?? await TestTokens.editor()}`)
        .set('On-Behalf-Of', 'akadmin')
        .send(body);

    beforeEach(async () => {
        server = await TestServers.writable();
    });
    afterEach(PlatformTest.reset);
    afterEach(() => vi.restoreAllMocks());

    it('refuses a note in a knowledge base with a content root, pointing at PUT /documents, and commits nothing', async () => {
        expect.assertions(3);

        const response = await post(DECISION);

        expect(response.status).toBe(400);
        expect(response.body.message).toBe('POST /notes no longer writes notes: create the note with PUT /documents under content/.');
        expect(server.github.commits).toEqual([]);
    });

    it('refuses a note in a knowledge base without a content root: it is read-only', async () => {
        expect.assertions(3);

        TestServers.roots({});

        const response = await post(DECISION);

        expect(response.status).toBe(400);
        expect(response.body.message).toBe('Knowledge base development has no content root (git.contentRoot), so it is read-only.');
        expect(server.github.commits).toEqual([]);
    });

    it('is refused to a reader with 403 before anything else: writing needs the knowledge base\'s EDITOR level', async () => {
        expect.assertions(2);

        expect((await post(DECISION, await TestTokens.reader())).status).toBe(403);
        expect((await post(DECISION, await TestTokens.with(DEVELOPMENT_ROLES.READER))).status).toBe(403);
    });

    it('answers 404 to a caller holding no level in the knowledge base, the same as a missing one', async () => {
        expect.assertions(2);

        expect((await post(DECISION, await TestTokens.with('knowledge-base-other.editor'))).status).toBe(404);
        expect((await post({ ...DECISION, kb: 'other' }, await TestTokens.with('knowledge-base-other.editor'))).status).toBe(404);
    });

    it('needs the username it writes for, as a username', async () => {
        expect.assertions(2);

        const token = await TestTokens.editor();
        const without = await server.request.post('/notes').set('Authorization', `Bearer ${token}`).send(DECISION);
        const forged = await server.request.post('/notes').set('Authorization', `Bearer ${token}`).set('On-Behalf-Of', 'a b').send(DECISION);

        expect(without.status).toBe(400);
        expect(forged.body.message).toContain('On-Behalf-Of must name the user');
    });
});
