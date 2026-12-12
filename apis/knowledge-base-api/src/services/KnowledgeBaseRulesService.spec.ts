import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import { OK_CONFIG_PATH } from '../rules/OkConfigSchema.js';
import { SourceAdapterFactory } from '../sources/SourceAdapterFactory.js';
import { FakeSourceAdapterFactory } from '../test/FakeSourceAdapterFactory.js';
import { ConfigService } from './ConfigService.js';
import { KnowledgeBaseRulesService } from './KnowledgeBaseRulesService.js';

const CONFIG = `
content:
  dir: content
contentRules:
  markdownlint:
    enabled: false
  frontmatter:
    enabled: true
    schemas:
      - appliesTo: "notes/**"
        file: .ok/schemas/note.schema.json
      - appliesTo:
          - "specs/**"
          - "!**/index"
        file: ./.ok/schemas/spec.schema.json
        enabled: false
      - file: .ok/schemas/note.schema.json
`;

const NOTE_SCHEMA = '{ "type": "object", "required": ["type"] }';
const SPEC_SCHEMA = '{ "type": "object" }';

describe('KnowledgeBaseRulesService', () => {
    let service: KnowledgeBaseRulesService;
    let sources: FakeSourceAdapterFactory;
    let kb: KnowledgeBaseConfig;

    const seedFixture = (revision: string): void => {
        sources.adapter.seed(revision, OK_CONFIG_PATH, CONFIG);
        sources.adapter.seed(revision, '.ok/schemas/note.schema.json', NOTE_SCHEMA);
        sources.adapter.seed(revision, '.ok/schemas/spec.schema.json', SPEC_SCHEMA);
    };

    beforeEach(async () => {
        sources = new FakeSourceAdapterFactory();
        await PlatformTest.create({ imports: [{ token: SourceAdapterFactory, use: sources }] });
        service = PlatformTest.get<KnowledgeBaseRulesService>(KnowledgeBaseRulesService);
        [kb] = PlatformTest.get<ConfigService>(ConfigService).config.knowledgeBases;
    });
    afterEach(PlatformTest.reset);
    afterEach(() => vi.restoreAllMocks());

    it('reads the config and the schema files it names at the given revision, once per file', async () => {
        expect.assertions(4);

        seedFixture('c1');

        const rules = await service.at(kb, 'c1');

        expect(rules).toMatchObject({
            revision: 'c1',
            config: true,
            enabled: true,
            mappings: [
                { file: '.ok/schemas/note.schema.json', appliesTo: ['notes/**'], enabled: true },
                { file: '.ok/schemas/spec.schema.json', appliesTo: ['specs/**', '!**/index'], enabled: false },
                { file: '.ok/schemas/note.schema.json', appliesTo: [], enabled: true }
            ],
            errors: []
        });
        expect(rules.schemas).toEqual(new Map<string, unknown>([
            ['.ok/schemas/note.schema.json', { type: 'object', required: ['type'] }],
            ['.ok/schemas/spec.schema.json', { type: 'object' }]
        ]));
        expect(sources.adapter.fileReads.map((read) => read.path)).toEqual([OK_CONFIG_PATH, '.ok/schemas/note.schema.json', '.ok/schemas/spec.schema.json']);
        expect(sources.adapter.fileReads.every((read) => read.revision === 'c1')).toBe(true);
    });

    it('fetches nothing for a revision it has read, and reads again for a new one', async () => {
        expect.assertions(4);

        seedFixture('c1');
        sources.adapter.seed('c2', OK_CONFIG_PATH, 'contentRules: {}\n');

        const first = await service.at(kb, 'c1');
        const reads = sources.adapter.fileReads.length;

        expect(await service.at(kb, 'c1')).toBe(first);
        expect(sources.adapter.fileReads).toHaveLength(reads);

        const next = await service.at(kb, 'c2');

        expect(next).toMatchObject({ revision: 'c2', config: true, enabled: false, mappings: [], errors: [] });
        expect(sources.adapter.fileReads.slice(reads)).toEqual([{ path: OK_CONFIG_PATH, revision: 'c2' }]);
    });

    it('has no rules when the repository holds no config, or the config is empty', async () => {
        expect.assertions(2);

        sources.adapter.seed('empty', OK_CONFIG_PATH, '');

        expect(await service.at(kb, 'none')).toMatchObject({ revision: 'none', config: false, enabled: false, mappings: [], errors: [] });
        expect(await service.at(kb, 'empty')).toMatchObject({ revision: 'empty', config: true, enabled: false, mappings: [], errors: [] });
    });

    it('has no rules when the source cannot read single files', async () => {
        expect.assertions(2);

        vi.spyOn(sources, 'get').mockReturnValue({ changes: () => Promise.reject(new Error('unused')) });

        const rules = await service.at(kb, 'c1');

        expect(rules).toMatchObject({ config: false, mappings: [], errors: [] });
        expect(rules.schemas.size).toBe(0);
    });

    it('reports a config that is not YAML, or not the shape OpenKnowledge writes, without failing', async () => {
        expect.assertions(4);

        sources.adapter.seed('yaml', OK_CONFIG_PATH, 'contentRules: [unclosed\n');
        sources.adapter.seed('shape', OK_CONFIG_PATH, 'contentRules:\n  frontmatter:\n    schemas: not-a-list\n');

        const yaml = await service.at(kb, 'yaml');

        expect(yaml).toMatchObject({ config: true, mappings: [] });
        expect(yaml.errors).toEqual([{ file: OK_CONFIG_PATH, message: expect.any(String) }]);

        const shape = await service.at(kb, 'shape');

        expect(shape).toMatchObject({ config: true, mappings: [] });
        expect(shape.errors).toEqual([{ file: OK_CONFIG_PATH, message: expect.stringContaining('contentRules.frontmatter.schemas') }]);
    });

    it('reports a malformed mapping and keeps the others', async () => {
        expect.assertions(2);

        sources.adapter.seed('c1', OK_CONFIG_PATH, [
            'contentRules:',
            '  frontmatter:',
            '    schemas:',
            '      - appliesTo: "a/**"',
            '      - file: ../outside.json',
            '      - file: /abs.json',
            '      - file: .ok/schemas/note.schema.json',
            '        appliesTo: 3'
        ].join('\n'));

        const rules = await service.at(kb, 'c1');

        expect(rules.mappings).toEqual([]);
        expect(rules.errors.map((error) => error.message.split(':')[0])).toEqual([
            'contentRules.frontmatter.schemas[0]',
            'contentRules.frontmatter.schemas[1]',
            'contentRules.frontmatter.schemas[2]',
            'contentRules.frontmatter.schemas[3]'
        ]);
    });

    it('reports a schema file that is missing, not JSON or not a schema, and keeps the ones that load', async () => {
        expect.assertions(2);

        sources.adapter.seed('c1', OK_CONFIG_PATH, [
            'contentRules:',
            '  frontmatter:',
            '    schemas:',
            '      - file: .ok/schemas/ok.schema.json',
            '      - file: .ok/schemas/missing.schema.json',
            '      - file: .ok/schemas/broken.schema.json',
            '      - file: .ok/schemas/list.schema.json'
        ].join('\n'));
        sources.adapter.seed('c1', '.ok/schemas/ok.schema.json', 'true');
        sources.adapter.seed('c1', '.ok/schemas/broken.schema.json', '{ "type": ');
        sources.adapter.seed('c1', '.ok/schemas/list.schema.json', '[]');

        const rules = await service.at(kb, 'c1');

        expect([...rules.schemas.keys()]).toEqual(['.ok/schemas/ok.schema.json']);
        expect(rules.errors).toEqual([
            { file: '.ok/schemas/missing.schema.json', message: 'Not found at this revision.' },
            { file: '.ok/schemas/broken.schema.json', message: expect.any(String) },
            { file: '.ok/schemas/list.schema.json', message: 'Not a JSON Schema: neither an object nor a boolean.' }
        ]);
    });

    it('converts each loaded schema to a validator once, and compiles each appliesTo', async () => {
        expect.assertions(4);

        seedFixture('c1');

        const rules = await service.at(kb, 'c1');

        expect([...rules.validators.keys()]).toEqual(['.ok/schemas/note.schema.json', '.ok/schemas/spec.schema.json']);
        expect(rules.validators.get('.ok/schemas/note.schema.json')?.issues({})).toHaveLength(1);
        expect(rules.mappings[1]?.scope.matches('specs/auth/spec')).toBe(true);
        expect(rules.mappings[1]?.scope.matches('specs/auth/index')).toBe(false);
    });

    it('reports a glob that does not compile, and keeps the mapping matching nothing through it', async () => {
        expect.assertions(3);

        sources.adapter.seed('c1', OK_CONFIG_PATH, [
            'contentRules:',
            '  frontmatter:',
            '    enabled: true',
            '    schemas:',
            '      - file: .ok/schemas/ok.schema.json',
            '        appliesTo: ["notes/[draft", "specs/**"]'
        ].join('\n'));
        sources.adapter.seed('c1', '.ok/schemas/ok.schema.json', 'true');

        const rules = await service.at(kb, 'c1');

        expect(rules.errors).toEqual([
            { file: OK_CONFIG_PATH, message: expect.stringMatching(/^contentRules\.frontmatter\.schemas\[0\]: appliesTo glob "notes\/\[draft" does not compile/) }
        ]);
        expect(rules.mappings[0]?.scope.matches('notes/draft')).toBe(false);
        expect(rules.mappings[0]?.scope.matches('specs/a')).toBe(true);
    });

    it('reports a schema the validator refuses, and builds no validator for it', async () => {
        expect.assertions(3);

        sources.adapter.seed('c1', OK_CONFIG_PATH, [
            'contentRules:',
            '  frontmatter:',
            '    schemas:',
            '      - file: .ok/schemas/ok.schema.json',
            '      - file: .ok/schemas/typo.schema.json'
        ].join('\n'));
        sources.adapter.seed('c1', '.ok/schemas/ok.schema.json', '{ "type": "object", "required": ["type"], "if": { "required": ["a"] }, "then": { "required": ["b"] } }');
        sources.adapter.seed('c1', '.ok/schemas/typo.schema.json', '{ "type": "object", "requird": ["type"] }');

        const rules = await service.at(kb, 'c1');

        expect([...rules.schemas.keys()]).toHaveLength(2);
        expect([...rules.validators.keys()]).toEqual(['.ok/schemas/ok.schema.json']);
        expect(rules.errors).toEqual([{ file: '.ok/schemas/typo.schema.json', message: expect.stringContaining('unknown keyword: "requird"') }]);
    });

    it('accepts a content.dir naming git.contentRoot, or none, and refuses any other', async () => {
        expect.assertions(5);

        sources.adapter.seed('same', OK_CONFIG_PATH, 'content:\n  dir: ./content/\n');
        sources.adapter.seed('unset', OK_CONFIG_PATH, 'contentRules: {}\n');
        sources.adapter.seed('other', OK_CONFIG_PATH, 'content:\n  dir: docs\n');

        const same = await service.at(kb, 'same');

        expect(same.contentDir).toBe('./content/');
        expect(() => service.assertContentDir(kb, same)).not.toThrow();

        const unset = await service.at(kb, 'unset');

        expect(() => service.assertContentDir(kb, unset)).not.toThrow();

        const other = await service.at(kb, 'other');

        expect(other.errors).toEqual([]);
        expect(() => service.assertContentDir(kb, other)).toThrow('content.dir to "docs"');
    });

    it('reports a source failure and reads again next time, since the rules may be fine', async () => {
        expect.assertions(3);

        seedFixture('c1');
        sources.adapter.fileFailure = new Error('GitHub unreachable');

        const failed = await service.at(kb, 'c1');

        expect(failed.errors).toEqual([{ file: OK_CONFIG_PATH, message: 'Could not be read: GitHub unreachable' }]);

        sources.adapter.fileFailure = undefined;

        const rules = await service.at(kb, 'c1');

        expect(rules.errors).toEqual([]);
        expect(rules.mappings).toHaveLength(3);
    });
});
