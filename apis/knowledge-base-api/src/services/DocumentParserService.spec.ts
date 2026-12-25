import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ContentType } from '../models/config/ContentType.enum.js';
import { type DocumentParserInput, DocumentParserService } from './DocumentParserService.js';

describe('DocumentParserService', () => {
    let parser: DocumentParserService;

    const input = (content: string, extra: Partial<DocumentParserInput> = {}): DocumentParserInput => ({
        externalId: 'content/a.md',
        content,
        contentType: ContentType.Markdown,
        title: null,
        name: 'a',
        roots: { contentRoot: 'content/', mirrorRoot: 'mirror/' },
        maxChars: 3000,
        overlapChars: 0,
        withLinks: true,
        ...extra
    });

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        parser = PlatformTest.get<DocumentParserService>(DocumentParserService);
    });
    afterEach(PlatformTest.reset);

    it('titles a document by the title it is given, else its H1, else its name', () => {
        expect(parser.parse(input('# Heading\n', { title: 'Field' })).title).toBe('Field');
        expect(parser.parse(input('---\ntype: gotcha\n---\n# Heading\n')).title).toBe('Heading');
        expect(parser.parse(input('text')).title).toBe('a');
        expect(parser.parse(input('text', { name: null })).title).toBeNull();
    });

    it('cuts markdown at sections, skipping the frontmatter', () => {
        const { chunks } = parser.parse(input('---\ntype: gotcha\n---\n# Note\n\n## Fact\n\nOne.\n\n## How to apply\n\nTwo.\n'));

        expect(chunks.map((chunk) => chunk.heading)).toEqual(['Fact', 'How to apply']);
        expect(chunks.some((chunk) => chunk.body.includes('type: gotcha'))).toBe(false);
    });

    it('finds the links of the frontmatter and the body, or none when they are not wanted', () => {
        const content = '---\nsuperseded_by: c.md\n---\n# Note\n\n[b](b.md)\n';

        expect(parser.parse(input(content)).links.map((link) => link.target)).toEqual(expect.arrayContaining(['content/b.md', 'content/c.md']));
        expect(parser.parse(input(content, { withLinks: false })).links).toEqual([]);
    });

    it('checks a document for a secret, frontmatter included, and answers its title when it holds none', () => {
        expect(parser.check(input('# Heading\n'))).toEqual({ secret: null, title: 'Heading' });
        expect(parser.check(input('---\npassword: hunter2hunter2\n---\n# Heading\n'))).toEqual({ secret: { line: 2, kind: 'a secret with its value' }, title: null });
    });

    it('scans a text that is not a document', () => {
        expect(parser.scan('Merged into another spec.')).toBeNull();
        expect(parser.scan('a\npassword: hunter2hunter2')).toEqual({ line: 2, kind: 'a secret with its value' });
    });
});
