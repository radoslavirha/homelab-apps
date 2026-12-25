import { PlatformTest } from '@tsed/platform-http/testing';
import { BadRequest, ServiceUnavailable } from '@tsed/exceptions';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import type { KnowledgeBaseSettings } from '../models/config/KnowledgeBaseSettings.js';
import { TestFakes } from '../test/TestFakes.js';
import { ConfigService } from './ConfigService.js';
import { DocumentParseError } from './DocumentParseError.js';
import { DocumentValidationService } from './DocumentValidationService.js';
import { ParserProcessService } from './ParserProcessService.js';

describe('DocumentValidationService', () => {
    let validation: DocumentValidationService;

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        validation = PlatformTest.get<DocumentValidationService>(DocumentValidationService);
    });
    afterEach(PlatformTest.reset);

    describe('document and deletable', () => {
        let kb: KnowledgeBaseConfig;
        let settings: KnowledgeBaseSettings;

        beforeEach(() => {
            // config/test.json: content root content/, mirror root mirror/.
            [kb] = PlatformTest.get<ConfigService>(ConfigService).config.knowledgeBases;
            settings = TestFakes.settings(kb);
        });

        it('accepts any .md path under the content root, at any depth, and answers its title, else its H1, else its path', async () => {
            expect.assertions(4);

            await expect(validation.document(kb, settings, 'content/users/jdoe/a/b.md', '---\ntitle: Field\n---\n# Heading\n')).resolves.toBe('Field');
            await expect(validation.document(kb, settings, 'content/a.md', '# Heading\n')).resolves.toBe('Heading');
            await expect(validation.document(kb, settings, 'content/x/y.md', 'No title, no frontmatter.\n')).resolves.toBe('content/x/y.md');
            await expect(validation.document(kb, settings, 'content/x/z.md', '---\n---\ntext\n')).resolves.toBe('content/x/z.md');
        });

        it('applies none of the spec or plan rules', async () => {
            expect.assertions(1);

            await expect(validation.document(kb, settings, 'content/work/kb/spec.md', '---\nstatus: wip\n---\n# T\n')).resolves.toBe('T');
        });

        it.each([
            ['outside the content root', 'raw/2026-10-20-note.md', 'must start with content/'],
            ['in a folder sharing only a name prefix', 'contents/a.md', 'must start with content/'],
            ['under the mirror root', 'mirror/homelab/a.md', 'mirror/ is generated'],
            ['with a .. segment', 'content/../raw/a.md', 'no . or .. segment'],
            ['with a . segment', 'content/./a.md', 'no . or .. segment'],
            ['with a leading /', '/content/a.md', 'no leading /'],
            ['with an empty segment', 'content//a.md', 'no empty segment'],
            ['not ending in .md', 'content/a.txt', 'must end in .md'],
            ['the content root itself', 'content/', 'no empty segment']
        ])('refuses a path %s, to write and to delete', async (_case, id, message) => {
            expect.assertions(3);

            await expect(validation.document(kb, settings, id, '# T\n')).rejects.toThrow(BadRequest);
            await expect(validation.document(kb, settings, id, '# T\n')).rejects.toThrow(message);
            expect(() => validation.deletable(kb, settings, id)).toThrow(message);
        });

        it('allows deleting any .md path under the content root', () => {
            expect(() => validation.deletable(kb, settings, 'content/users/jdoe/a/b.md')).not.toThrow();
        });

        it('goes by the roots of the settings it is given, not those of the API config', async () => {
            expect.assertions(2);

            const moved = TestFakes.settings(kb, { contentRoot: 'docs/' });

            await expect(validation.document(kb, moved, 'docs/a.md', '# T\n')).resolves.toBe('T');
            await expect(validation.document(kb, moved, 'content/a.md', '# T\n')).rejects.toThrow('must start with docs/');
        });

        it('refuses to write or delete under the skills folder, which only the repository changes', async () => {
            expect.assertions(4);

            const withSkills = TestFakes.settings(kb, { skillsPath: 'content/.agents/skills/' });
            const id = 'content/.agents/skills/a/SKILL.md';

            await expect(validation.document(kb, withSkills, id, '# T\n')).rejects.toThrow(BadRequest);
            await expect(validation.document(kb, withSkills, id, '# T\n')).rejects.toThrow('skills');
            expect(() => validation.deletable(kb, withSkills, id)).toThrow('skills');
            await expect(validation.document(kb, settings, id, '# T\n')).resolves.toBe('T');
        });

        it.each([
            ['repeats a key', '---\ntype: a\ntype: b\n---\n# T\n', 'Map keys must be unique'],
            ['repeats a nested key', '---\nx: { a: 1, a: 2 }\n---\n# T\n', 'Map keys must be unique'],
            ['does not parse', '---\nrepos: [open\n---\n# T\n', 'not a YAML mapping'],
            ['is a list, not a mapping', '---\n- a\n---\n# T\n', 'Frontmatter is not a mapping'],
            ['is never closed', '---\ntype: a\n# T\n', 'never closes it']
        ])('refuses a frontmatter that %s', async (_case, content, message) => {
            expect.assertions(1);

            await expect(validation.document(kb, settings, 'content/a.md', content)).rejects.toThrow(message);
        });

        it('refuses a secret in the document, saying on which line', async () => {
            expect.assertions(1);

            await expect(validation.document(kb, settings, 'content/a.md', '# T\npassword: hunter2hunter2\n')).rejects.toThrow(/holds a secret with its value \(line 2\)/);
        });
    });

    describe('a text that cannot be processed', () => {
        it('is refused, saying what and why', async () => {
            expect.assertions(2);

            vi.spyOn(PlatformTest.get<ParserProcessService>(ParserProcessService), 'scan').mockRejectedValue(new DocumentParseError('takes longer than 10 s to process'));

            const result = validation.refuseSecrets('text', 'the reason');

            await expect(result).rejects.toBeInstanceOf(BadRequest);
            await expect(result).rejects.toThrow('Refused: the reason takes longer than 10 s to process. Nothing was written. Shorten or simplify it, or split it.');
        });

        it('is not blamed for a parser that is unavailable', async () => {
            expect.assertions(1);

            const unavailable = new ServiceUnavailable('Not now.');

            vi.spyOn(PlatformTest.get<ParserProcessService>(ParserProcessService), 'scan').mockRejectedValue(unavailable);

            await expect(validation.refuseSecrets('text', 'the reason')).rejects.toBe(unavailable);
        });
    });

    describe('onBehalfOf', () => {
        it('answers a username', () => {
            expect(validation.onBehalfOf('first.last@example.test')).toBe('first.last@example.test');
        });

        it.each([undefined, '', 'two words', 'line\nbreak', 'x'.repeat(151)])('refuses %j', (value) => {
            expect(() => validation.onBehalfOf(value)).toThrow(/On-Behalf-Of must name the user/);
        });
    });

    describe('refuseSecrets', () => {
        it('says what looked like a secret, and where, but not the value', async () => {
            expect.assertions(2);

            await expect(validation.refuseSecrets('a\npassword: hunter2hunter2', 'the reason')).rejects.toThrow(
                'Refused: the reason looks like it holds a secret with its value (line 2). The knowledge base is written as if it were public — remove it.'
            );
            await expect(validation.refuseSecrets('Merged into another spec.', 'the reason')).resolves.toBeUndefined();
        });
    });
});
