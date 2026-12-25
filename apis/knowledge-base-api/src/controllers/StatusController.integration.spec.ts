import { PlatformTest } from '@tsed/platform-http/testing';
import type SuperTest from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { KnowledgeBaseLayout } from '../models/config/KnowledgeBaseLayout.enum.js';
import { RunOutcome } from '../models/RunOutcome.enum.js';
import { IndexingLoopService } from '../services/IndexingLoopService.js';
import type { FakeSourceAdapterFactory } from '../test/FakeSourceAdapterFactory.js';
import { TestServers } from '../test/TestServers.js';
import { CORPUS } from '../test/corpus.js';
import { TestTokens } from '../test/TestTokens.js';
import { DEVELOPMENT_ROLES } from '../test/roles.js';

describe('StatusController (integration)', () => {
    let request: SuperTest.Agent;
    let sources: FakeSourceAdapterFactory;

    beforeEach(async () => {
        ({ request, sources } = await TestServers.indexed());
    });
    afterEach(PlatformTest.reset);
    afterEach(() => vi.restoreAllMocks());

    it('reports the indexed revision, the last run, counts per area and embedding progress', async () => {
        expect.assertions(5);

        const response = await request.get('/status').set('Authorization', `Bearer ${await TestTokens.reader()}`);

        expect(response.status).toBe(200);
        expect(response.body.indexer).toEqual({ enabled: false, intervalMs: 300_000, running: false });

        const [kb] = response.body.knowledgeBases;

        expect(kb).toMatchObject({
            id: 'development',
            source: 'GIT',
            cursor: 'c1',
            lastRun: { outcome: RunOutcome.Success, error: null },
            documents: CORPUS.length,
            chunks: CORPUS.length,
            areas: [
                { area: 'homelab-apps', documents: 1 },
                { area: 'notes', documents: 4 },
                { area: 'specs', documents: 2 }
            ],
            models: [{ name: 'test-embed:v1', dimensions: 4, active: true, embedded: CORPUS.length, pending: 0 }]
        });
        expect(new Date(kb.lastSuccessAt).getTime()).toBeGreaterThan(0);
        expect(new Date(kb.lastRun.finishedAt).getTime()).toBeGreaterThanOrEqual(new Date(kb.lastRun.startedAt).getTime());
    });

    it('names the source\'s roots and the layout, null when the knowledge base sets none', async () => {
        expect.assertions(2);

        const unset = await request.get('/status').set('Authorization', `Bearer ${await TestTokens.reader()}`);

        expect(unset.body.knowledgeBases[0]).toMatchObject({ contentRoot: 'content/', mirrorRoot: 'mirror/', layout: null });

        // The repository declares a layout from the next commit on; a run indexes it.
        sources.adapter.seed('c2', 'kb.yaml', 'id: development\nlayout: OKF\n');
        sources.adapter.next = { upserts: [], deletes: [], cursor: 'c2', complete: false };
        await PlatformTest.get<IndexingLoopService>(IndexingLoopService).run({ knowledgeBases: ['development'], full: false, manual: true });

        const set = await request.get('/status').set('Authorization', `Bearer ${await TestTokens.reader()}`);

        expect(set.body.knowledgeBases[0].layout).toBe(KnowledgeBaseLayout.OkfV03);
    });

    it('has no rules for a repository without .ok/config.yml', async () => {
        expect.assertions(1);

        const response = await request.get('/status').set('Authorization', `Bearer ${await TestTokens.reader()}`);

        expect(response.body.knowledgeBases[0].rules).toEqual({ commit: 'c1', config: false, enabled: false, mappings: [], errors: [] });
    });

    it('lists the knowledge bases a caller holding only their own reader role may read', async () => {
        expect.assertions(2);

        const response = await request.get('/status').set('Authorization', `Bearer ${await TestTokens.with(DEVELOPMENT_ROLES.READER)}`);

        expect(response.status).toBe(200);
        expect(response.body.knowledgeBases.map((kb: { id: string }) => kb.id)).toEqual(['development']);
    });

    it('refuses a caller that may read no knowledge base', async () => {
        expect.assertions(2);

        expect((await request.get('/status')).status).toBe(401);
        expect((await request.get('/status').set('Authorization', `Bearer ${await TestTokens.noRole()}`)).status).toBe(403);
    });

    it('refuses a forged, foreign, expired or non-bearer credential with 401, saying nothing about why', async () => {
        const credentials = await TestTokens.refusedCredentials();

        expect.assertions(credentials.length * 2);

        for (const [reason, authorization] of credentials) {
            const response = await request.get('/status').set('Authorization', authorization);

            expect(response.status, reason).toBe(401);
            expect(JSON.stringify(response.body), reason).not.toContain(TestTokens.FOREIGN_AUDIENCE);
        }
    });
});

describe('StatusController (integration): knowledge base rules', () => {
    afterEach(PlatformTest.reset);

    const status = async (files: Record<string, string>): Promise<{ rules: unknown; lastRun: { outcome: string } }> => {
        const { request } = await TestServers.indexed(files);
        const response = await request.get('/status').set('Authorization', `Bearer ${await TestTokens.reader()}`);

        return response.body.knowledgeBases[0];
    };

    it('shows the rules of the indexed commit: each mapping, its globs and whether its schema loaded', async () => {
        expect.assertions(2);

        const kb = await status({
            '.ok/config.yml': [
                'contentRules:',
                '  frontmatter:',
                '    enabled: true',
                '    schemas:',
                '      - appliesTo: "**"',
                '        file: .ok/schemas/concept.schema.json',
                '      - appliesTo: ["specs/**", "!**/index"]',
                '        file: .ok/schemas/spec.schema.json'
            ].join('\n'),
            '.ok/schemas/concept.schema.json': '{ "type": "object", "required": ["type"] }',
            '.ok/schemas/spec.schema.json': '{ "type": "object" }'
        });

        expect(kb.lastRun.outcome).toBe(RunOutcome.Success);
        expect(kb.rules).toEqual({
            commit: 'c1',
            config: true,
            enabled: true,
            mappings: [
                { file: '.ok/schemas/concept.schema.json', appliesTo: ['**'], enabled: true, loaded: true },
                { file: '.ok/schemas/spec.schema.json', appliesTo: ['specs/**', '!**/index'], enabled: true, loaded: true }
            ],
            errors: []
        });
    });

    it('reports a broken config and a missing schema file, and the run still succeeds', async () => {
        expect.assertions(4);

        const broken = await status({ '.ok/config.yml': 'contentRules: [unclosed\n' });

        expect(broken.lastRun.outcome).toBe(RunOutcome.Success);
        expect(broken.rules).toEqual({
            commit: 'c1',
            config: true,
            enabled: false,
            mappings: [],
            errors: [{ file: '.ok/config.yml', message: expect.any(String) }]
        });

        await PlatformTest.reset();

        const missing = await status({ '.ok/config.yml': 'contentRules:\n  frontmatter:\n    schemas:\n      - file: .ok/schemas/gone.schema.json\n' });

        expect(missing.lastRun.outcome).toBe(RunOutcome.Success);
        expect(missing.rules).toMatchObject({
            mappings: [{ file: '.ok/schemas/gone.schema.json', appliesTo: [], enabled: true, loaded: false }],
            errors: [{ file: '.ok/schemas/gone.schema.json', message: 'Not found at this revision.' }]
        });
    });

    it('reports a glob that does not compile and a schema the validator refuses, and the run still succeeds', async () => {
        expect.assertions(2);

        const kb = await status({
            '.ok/config.yml': [
                'contentRules:',
                '  frontmatter:',
                '    enabled: true',
                '    schemas:',
                '      - appliesTo: ["notes/[draft", "specs/**"]',
                '        file: .ok/schemas/spec.schema.json',
                '      - file: .ok/schemas/loose.schema.json'
            ].join('\n'),
            '.ok/schemas/spec.schema.json': '{ "type": "object" }',
            '.ok/schemas/loose.schema.json': '{ "type": "object", "properties": { "created": { "type": "string", "format": "colour" } } }'
        });

        expect(kb.lastRun.outcome).toBe(RunOutcome.Success);
        expect(kb.rules).toMatchObject({
            mappings: [
                { file: '.ok/schemas/spec.schema.json', appliesTo: ['notes/[draft', 'specs/**'], enabled: true, loaded: true },
                { file: '.ok/schemas/loose.schema.json', appliesTo: [], enabled: true, loaded: false }
            ],
            errors: [
                { file: '.ok/config.yml', message: expect.stringMatching(/^contentRules\.frontmatter\.schemas\[0\]: appliesTo glob "notes\/\[draft" does not compile/) },
                { file: '.ok/schemas/loose.schema.json', message: expect.stringContaining('unknown format "colour"') }
            ]
        });
    });
});
