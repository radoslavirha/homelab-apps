import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ContentType } from '../models/config/ContentType.enum.js';
import { type DocumentParserInput, DocumentParserService } from './DocumentParserService.js';
import { SecretScanService } from './SecretScanService.js';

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
        impactKeys: [],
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

    it('marks the links under the impact keys as dependencies, and records none of them without links', () => {
        const content = '---\nneeds: "[[b]]"\n---\n# Note\n\n[c](c.md)\n';

        expect(parser.parse(input(content, { impactKeys: ['needs'] })).links.map((link) => [link.target, link.dependency])).toEqual([['content/c.md', false], ['content/b.md', true]]);
        expect(parser.parse(input(content, { impactKeys: ['needs'], withLinks: false })).links).toEqual([]);
    });

    it('checks a document for a secret, frontmatter included, and answers its title when it holds none', async () => {
        expect.assertions(2);

        await expect(parser.check(input('# Heading\n'))).resolves.toEqual({ secret: null, title: 'Heading' });
        await expect(parser.check(input('---\npassword: hunter2hunter2\n---\n# Heading\n')))
            .resolves.toEqual({ secret: { line: 2, kind: 'a secret with its value' }, title: null });
    });

    it('never answers for a document whose scan fails', async () => {
        expect.assertions(1);

        const error = new Error('A rule failed.');

        vi.spyOn(PlatformTest.get<SecretScanService>(SecretScanService), 'scan').mockRejectedValue(error);

        await expect(parser.check(input('# Heading\n'))).rejects.toBe(error);
    });

    it('scans a text that is not a document', async () => {
        expect.assertions(2);

        await expect(parser.scan('Merged into another spec.')).resolves.toBeNull();
        await expect(parser.scan('a\npassword: hunter2hunter2')).resolves.toEqual({ line: 2, kind: 'a secret with its value' });
    });
});
