import { PlatformTest } from '@tsed/platform-http/testing';
import { BadRequest } from '@tsed/exceptions';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import type { KnowledgeBaseSettings } from '../models/config/KnowledgeBaseSettings.js';
import { OK_CONFIG_PATH } from '../rules/OkConfigSchema.js';
import { SourceAdapterFactory } from '../sources/SourceAdapterFactory.js';
import { FakeSourceAdapterFactory } from '../test/FakeSourceAdapterFactory.js';
import { TestFakes } from '../test/TestFakes.js';
import { ConfigService } from './ConfigService.js';
import { FrontmatterRulesService, RULES_FINDING_ERROR_NAME } from './FrontmatterRulesService.js';
import { KnowledgeBaseRulesService } from './KnowledgeBaseRulesService.js';

const NOTE_SCHEMA = '{ "type": "object", "required": ["type"], "properties": { "status": { "enum": ["draft", "stable"] } } }';
const TAGS_SCHEMA = '{ "type": "object", "properties": { "tags": { "type": "array", "items": { "type": "string" } } } }';

/** `.ok/config.yml` with `enabled` and the mappings given. */
const config = (enabled: boolean, mappings: string[]): string => [
    'contentRules:',
    '  frontmatter:',
    `    enabled: ${String(enabled)}`,
    '    schemas:',
    ...mappings
].join('\n');

describe('FrontmatterRulesService', () => {
    let service: FrontmatterRulesService;
    let rules: KnowledgeBaseRulesService;
    let sources: FakeSourceAdapterFactory;
    let kb: KnowledgeBaseConfig;
    let settings: KnowledgeBaseSettings;

    const seed = (commit: string, ok: string): void => {
        sources.adapter.seed(commit, OK_CONFIG_PATH, ok);
        sources.adapter.seed(commit, '.ok/schemas/note.schema.json', NOTE_SCHEMA);
        sources.adapter.seed(commit, '.ok/schemas/tags.schema.json', TAGS_SCHEMA);
    };

    beforeEach(async () => {
        sources = new FakeSourceAdapterFactory();
        await PlatformTest.create({ imports: [{ token: SourceAdapterFactory, use: sources }] });
        service = PlatformTest.get<FrontmatterRulesService>(FrontmatterRulesService);
        rules = PlatformTest.get<KnowledgeBaseRulesService>(KnowledgeBaseRulesService);
        [kb] = PlatformTest.get<ConfigService>(ConfigService).config.knowledgeBases;
        settings = TestFakes.settings(kb);
    });
    afterEach(PlatformTest.reset);
    afterEach(() => vi.restoreAllMocks());

    describe('findings', () => {
        it('validates by every schema whose appliesTo matches the path inside the content root, without extension', async () => {
            expect.assertions(3);

            seed('c1', config(true, [
                '      - file: .ok/schemas/note.schema.json',
                '        appliesTo: ["notes/**", "!**/index"]',
                '      - file: .ok/schemas/tags.schema.json'
            ]));

            const at = await rules.at(kb, 'c1');

            expect(service.findings(kb, settings, at, 'content/notes/a.md', { status: 'gone', tags: [1] })).toEqual([
                { file: '.ok/schemas/note.schema.json', path: 'type', message: 'must have required property \'type\'' },
                { file: '.ok/schemas/note.schema.json', path: 'status', message: expect.any(String) },
                { file: '.ok/schemas/tags.schema.json', path: 'tags.0', message: expect.any(String) }
            ]);
            expect(service.findings(kb, settings, at, 'content/notes/index.md', { tags: ['a'] })).toEqual([]);
            expect(service.findings(kb, settings, at, 'content/notes/a.md', { type: 'note', status: 'draft', tags: ['a'], extra: true })).toEqual([]);
        });

        it('validates a schema once though several mappings bring it into scope', async () => {
            expect.assertions(1);

            seed('c1', config(true, [
                '      - file: .ok/schemas/note.schema.json',
                '        appliesTo: "notes/**"',
                '      - file: .ok/schemas/note.schema.json'
            ]));

            expect(service.findings(kb, settings, await rules.at(kb, 'c1'), 'content/notes/a.md', {})).toHaveLength(1);
        });

        it('validates nothing when the rules are disabled, a mapping is parked, or the document is outside the content root', async () => {
            expect.assertions(3);

            seed('c1', config(false, ['      - file: .ok/schemas/note.schema.json']));
            seed('c2', config(true, ['      - file: .ok/schemas/note.schema.json', '        enabled: false']));
            seed('c3', config(true, ['      - file: .ok/schemas/note.schema.json']));

            expect(service.findings(kb, settings, await rules.at(kb, 'c1'), 'content/a.md', {})).toEqual([]);
            expect(service.findings(kb, settings, await rules.at(kb, 'c2'), 'content/a.md', {})).toEqual([]);
            expect(service.findings(kb, settings, await rules.at(kb, 'c3'), 'mirror/repo/a.md', {})).toEqual([]);
        });

        it('validates nothing by a schema that did not load', async () => {
            expect.assertions(2);

            sources.adapter.seed('c1', OK_CONFIG_PATH, config(true, ['      - file: .ok/schemas/typo.schema.json']));
            sources.adapter.seed('c1', '.ok/schemas/typo.schema.json', '{ "type": "object", "requird": ["b"] }');

            const at = await rules.at(kb, 'c1');

            expect(at.errors).not.toEqual([]);
            expect(service.findings(kb, settings, at, 'content/a.md', { a: 1 })).toEqual([]);
        });
    });

    describe('check', () => {
        it('refuses a frontmatter that breaks the rules at the source\'s head, listing each finding', async () => {
            expect.assertions(3);

            sources.adapter.next = { upserts: [], deletes: [], cursor: 'c7', complete: false };
            seed('c7', config(true, ['      - file: .ok/schemas/note.schema.json']));

            const refusal = await service.check(kb, settings, 'content/a.md', { status: 'gone' }).catch((error: unknown) => error);

            expect(refusal).toBeInstanceOf(BadRequest);
            expect(refusal).toMatchObject({
                message: expect.stringMatching(/^content\/a\.md breaks the knowledge base's frontmatter rules: type: must have required property 'type' \(\.ok\/schemas\/note\.schema\.json\); status: .+ \(\.ok\/schemas\/note\.schema\.json\)$/),
                errors: [
                    { name: RULES_FINDING_ERROR_NAME, file: '.ok/schemas/note.schema.json', path: 'type', message: 'must have required property \'type\'' },
                    { name: RULES_FINDING_ERROR_NAME, file: '.ok/schemas/note.schema.json', path: 'status', message: expect.any(String) }
                ]
            });
            expect(sources.adapter.fileReads.every((read) => read.revision === 'c7')).toBe(true);
        });

        it('accepts a frontmatter that keeps the rules, and one in a KB without rules', async () => {
            expect.assertions(2);

            seed('c0', config(true, ['      - file: .ok/schemas/note.schema.json']));

            await expect(service.check(kb, settings, 'content/a.md', { type: 'note' })).resolves.toBeUndefined();

            sources.adapter.next = { upserts: [], deletes: [], cursor: 'c1', complete: false };

            await expect(service.check(kb, settings, 'content/a.md', {})).resolves.toBeUndefined();
        });

        it('checks nothing for a source that cannot name its head', async () => {
            expect.assertions(2);

            const at = vi.spyOn(rules, 'at');

            vi.spyOn(sources, 'get').mockReturnValue({ changes: () => Promise.reject(new Error('unused')) });

            await expect(service.check(kb, settings, 'content/a.md', {})).resolves.toBeUndefined();
            expect(at).not.toHaveBeenCalled();
        });
    });
});
