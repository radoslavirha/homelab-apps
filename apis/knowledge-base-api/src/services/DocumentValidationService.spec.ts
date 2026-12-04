import { PlatformTest } from '@tsed/platform-http/testing';
import { BadRequest } from '@tsed/exceptions';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import { ConfigService } from './ConfigService.js';
import { DocumentValidationService } from './DocumentValidationService.js';

const SPEC = '---\nstatus: in-progress\nrepos: [homelab, homelab-apps]\ncreated: 2026-10-20\n---\n\n```\n# not a title\n```\n\n# The title\n';

describe('DocumentValidationService', () => {
    let validation: DocumentValidationService;

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        validation = PlatformTest.get<DocumentValidationService>(DocumentValidationService);
    });
    afterEach(PlatformTest.reset);

    describe('workDocument', () => {
        it('accepts a spec or a plan and answers its title, the first H1 outside a fence', () => {
            expect(validation.workDocument('work/2026-10-20-kb-write-tool/spec.md', SPEC)).toBe('The title');
            expect(validation.workDocument('work/2026-10-20-kb-write-tool/plan.md', SPEC.replace('[homelab, homelab-apps]', '[]'))).toBe('The title');
        });

        it('accepts a block list of repos and a byte-order mark', () => {
            expect(validation.workDocument('work/2026-10-20-x/spec.md', `﻿${SPEC.replace('[homelab, homelab-apps]', '\n  - homelab')}`)).toBe('The title');
        });

        it('names every problem at once', () => {
            expect(() => validation.workDocument('work/2026-10-20-x/spec.md', '---\nstatus: wip\nrepos: [ ""]\n---\ntext\n')).toThrow(
                'work/2026-10-20-x/spec.md is not a valid spec or plan: status: must be one of draft, approved, in-progress, done, abandoned, reference; '
                + 'repos: must be a list of repository names, e.g. [homelab, homelab-apps], or []; created: must be a YYYY-MM-DD date; it needs a "# " title line.'
            );
        });

        it('refuses a secret in the document', () => {
            expect(() => validation.workDocument('work/2026-10-20-x/spec.md', `${SPEC}\npassword: hunter2hunter2\n`)).toThrow(/holds a secret with its value \(line 13\)/);
        });
    });

    describe('writablePath', () => {
        it.each([
            ['mirror/homelab/docs/a.md', 'mirror/ is generated'],
            ['raw/2026-10-20-note.md', 'raw/ notes are append-only'],
            ['README.md', 'A spec or plan id must be'],
            ['work/2026-10-20-Upper/spec.md', 'A spec or plan id must be'],
            ['work/2026-13-01-x/spec.md', 'with a real date'],
            ['work/2026-10-20-x/sub/spec.md', 'A spec or plan id must be']
        ])('refuses %s', (id, message) => {
            expect(() => validation.writablePath(id)).toThrow(BadRequest);
            expect(() => validation.writablePath(id)).toThrow(message);
        });
    });

    describe('deletablePath', () => {
        it('allows a note and a work/ document', () => {
            expect(() => validation.deletablePath('raw/2026-10-20-note.md')).not.toThrow();
            expect(() => validation.deletablePath('work/2026-10-20-x/plan.md')).not.toThrow();
        });

        it.each([
            ['mirror/homelab/docs/a.md', 'mirror/ is generated'],
            ['raw/note.md', 'Only a raw/ note'],
            ['work/2026-10-20-x/notes.md', 'Only a raw/ note']
        ])('refuses %s', (id, message) => {
            expect(() => validation.deletablePath(id)).toThrow(message);
        });
    });

    describe('in a KB with a content root', () => {
        let kb: KnowledgeBaseConfig;

        beforeEach(() => {
            const [development] = PlatformTest.get<ConfigService>(ConfigService).config.knowledgeBases;

            kb = { ...development, git: { ...development.git, contentRoot: 'content/', mirrorRoot: 'mirror/' } };
        });

        it('accepts any .md path under the content root, at any depth, and answers its title, else its H1, else its path', () => {
            expect(validation.document(kb, 'content/users/jdoe/a/b.md', '---\ntitle: Field\n---\n# Heading\n')).toBe('Field');
            expect(validation.document(kb, 'content/a.md', '# Heading\n')).toBe('Heading');
            expect(validation.document(kb, 'content/x/y.md', 'No title, no frontmatter.\n')).toBe('content/x/y.md');
            expect(validation.document(kb, 'content/x/z.md', '---\n---\ntext\n')).toBe('content/x/z.md');
        });

        it('applies none of the spec or plan rules', () => {
            expect(validation.document(kb, 'content/work/kb/spec.md', '---\nstatus: wip\n---\n# T\n')).toBe('T');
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
            expect(() => validation.document(kb, id, '# T\n')).toThrow(BadRequest);
            expect(() => validation.document(kb, id, '# T\n')).toThrow(message);
            expect(() => validation.deletable(kb, id)).toThrow(message);
        });

        it('allows deleting any .md path under the content root', () => {
            expect(() => validation.deletable(kb, 'content/users/jdoe/a/b.md')).not.toThrow();
        });

        it.each([
            ['repeats a key', '---\ntype: a\ntype: b\n---\n# T\n', 'Map keys must be unique'],
            ['repeats a nested key', '---\nx: { a: 1, a: 2 }\n---\n# T\n', 'Map keys must be unique'],
            ['does not parse', '---\nrepos: [open\n---\n# T\n', 'not a YAML mapping'],
            ['is a list, not a mapping', '---\n- a\n---\n# T\n', 'Frontmatter is not a mapping'],
            ['is never closed', '---\ntype: a\n# T\n', 'never closes it']
        ])('refuses a frontmatter that %s', (_case, content, message) => {
            expect(() => validation.document(kb, 'content/a.md', content)).toThrow(message);
        });

        it('refuses a secret in the document', () => {
            expect(() => validation.document(kb, 'content/a.md', '# T\npassword: hunter2hunter2\n')).toThrow(/holds a secret with its value/);
        });
    });

    describe('in a KB without a content root', () => {
        it('keeps the spec and plan rules for writes and the raw/ and work/ rules for deletes', () => {
            const [kb] = PlatformTest.get<ConfigService>(ConfigService).config.knowledgeBases;

            expect(validation.document(kb, 'work/2026-10-20-kb-write-tool/spec.md', SPEC)).toBe('The title');
            expect(() => validation.document(kb, 'work/2026-10-20-x/notes.md', SPEC)).toThrow('spec.md or plan.md');
            expect(() => validation.deletable(kb, 'raw/2026-10-20-note.md')).not.toThrow();
            expect(() => validation.deletable(kb, 'README.md')).toThrow('Only a raw/ note');
        });
    });

    describe('isNoteId', () => {
        it('is a raw/ note named after a real date', () => {
            expect(validation.isNoteId('raw/2026-09-06-old-note.md')).toBe(true);
            expect(validation.isNoteId('raw/2026-02-30-old.md')).toBe(false);
            expect(validation.isNoteId('work/2026-09-06-old/spec.md')).toBe(false);
        });
    });

    describe('isCalendarDate', () => {
        it('is YYYY-MM-DD on a day that exists', () => {
            expect(validation.isCalendarDate('2024-02-29')).toBe(true);
            expect(validation.isCalendarDate('2026-02-29')).toBe(false);
            expect(validation.isCalendarDate('2026-1-01')).toBe(false);
            expect(validation.isCalendarDate(20261020)).toBe(false);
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
