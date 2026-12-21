import { PlatformTest } from '@tsed/platform-http/testing';
import { BadRequest } from '@tsed/exceptions';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import type { KnowledgeBaseSettings } from '../models/config/KnowledgeBaseSettings.js';
import { TestFakes } from '../test/TestFakes.js';
import { ConfigService } from './ConfigService.js';
import { DocumentValidationService } from './DocumentValidationService.js';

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

        it('accepts any .md path under the content root, at any depth, and answers its title, else its H1, else its path', () => {
            expect(validation.document(kb, settings, 'content/users/jdoe/a/b.md', '---\ntitle: Field\n---\n# Heading\n')).toBe('Field');
            expect(validation.document(kb, settings, 'content/a.md', '# Heading\n')).toBe('Heading');
            expect(validation.document(kb, settings, 'content/x/y.md', 'No title, no frontmatter.\n')).toBe('content/x/y.md');
            expect(validation.document(kb, settings, 'content/x/z.md', '---\n---\ntext\n')).toBe('content/x/z.md');
        });

        it('applies none of the spec or plan rules', () => {
            expect(validation.document(kb, settings, 'content/work/kb/spec.md', '---\nstatus: wip\n---\n# T\n')).toBe('T');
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
        ])('refuses a path %s, to write and to delete', (_case, id, message) => {
            expect(() => validation.document(kb, settings, id, '# T\n')).toThrow(BadRequest);
            expect(() => validation.document(kb, settings, id, '# T\n')).toThrow(message);
            expect(() => validation.deletable(kb, settings, id)).toThrow(message);
        });

        it('allows deleting any .md path under the content root', () => {
            expect(() => validation.deletable(kb, settings, 'content/users/jdoe/a/b.md')).not.toThrow();
        });

        it('goes by the roots of the settings it is given, not those of the API config', () => {
            const moved = TestFakes.settings(kb, { contentRoot: 'docs/' });

            expect(validation.document(kb, moved, 'docs/a.md', '# T\n')).toBe('T');
            expect(() => validation.document(kb, moved, 'content/a.md', '# T\n')).toThrow('must start with docs/');
        });

        it('refuses to write or delete under the skills folder, which only the repository changes', () => {
            const withSkills = TestFakes.settings(kb, { skillsPath: 'content/.agents/skills/' });
            const id = 'content/.agents/skills/a/SKILL.md';

            expect(() => validation.document(kb, withSkills, id, '# T\n')).toThrow(BadRequest);
            expect(() => validation.document(kb, withSkills, id, '# T\n')).toThrow('skills');
            expect(() => validation.deletable(kb, withSkills, id)).toThrow('skills');
            expect(validation.document(kb, settings, id, '# T\n')).toBe('T');
        });

        it.each([
            ['repeats a key', '---\ntype: a\ntype: b\n---\n# T\n', 'Map keys must be unique'],
            ['repeats a nested key', '---\nx: { a: 1, a: 2 }\n---\n# T\n', 'Map keys must be unique'],
            ['does not parse', '---\nrepos: [open\n---\n# T\n', 'not a YAML mapping'],
            ['is a list, not a mapping', '---\n- a\n---\n# T\n', 'Frontmatter is not a mapping'],
            ['is never closed', '---\ntype: a\n# T\n', 'never closes it']
        ])('refuses a frontmatter that %s', (_case, content, message) => {
            expect(() => validation.document(kb, settings, 'content/a.md', content)).toThrow(message);
        });

        it('refuses a secret in the document, saying on which line', () => {
            expect(() => validation.document(kb, settings, 'content/a.md', '# T\npassword: hunter2hunter2\n')).toThrow(/holds a secret with its value \(line 2\)/);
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
        it('says what looked like a secret, and where, but not the value', () => {
            expect(() => validation.refuseSecrets('a\npassword: hunter2hunter2', 'the reason')).toThrow(
                'Refused: the reason looks like it holds a secret with its value (line 2). The knowledge base is written as if it were public — remove it.'
            );
            expect(() => validation.refuseSecrets('Merged into another spec.', 'the reason')).not.toThrow();
        });
    });
});
