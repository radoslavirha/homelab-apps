import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { type LinkEdge, LinkExtractorService } from './LinkExtractorService.js';

const NOTE = 'content/notes/a.md';
const MIRRORED = 'mirror/homelab-apps/docs/guide.md';
const ROOTS = { contentRoot: 'content/', mirrorRoot: 'mirror/' };

describe('LinkExtractorService', () => {
    let service: LinkExtractorService;

    const extract = (body: string, id: string = NOTE, frontmatter: Record<string, unknown> = {}, impactKeys: string[] = []): LinkEdge[] =>
        service.extract({ id, body, frontmatter, roots: ROOTS, impactKeys });
    const internal = (target: string, anchor: string | null = null): LinkEdge =>
        ({ targetKb: null, target, anchor, origin: 'body', state: 'internal', dependency: false });

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        service = PlatformTest.get<LinkExtractorService>(LinkExtractorService);
    });
    afterEach(PlatformTest.reset);

    it('resolves a link of a mirrored document inside its repository folder', () => {
        expect(extract('[a](../README.md) [b](/AGENTS.md)', MIRRORED)).toEqual([
            internal('mirror/homelab-apps/README.md'),
            internal('mirror/homelab-apps/AGENTS.md')
        ]);
    });

    it('reads `superseded_by`, one or a list, with the rules of a body link', () => {
        const origin = 'frontmatter:superseded_by';

        expect([
            ...extract('', NOTE, { superseded_by: '/specs/b.md' }),
            ...extract('', NOTE, { superseded_by: ['b.md', 'kb:home/content/c.md', 3] })
        ]).toEqual([
            { ...internal('content/specs/b.md'), origin },
            { ...internal('content/notes/b.md'), origin },
            { targetKb: 'home', target: 'content/c.md', anchor: null, origin, state: 'kb', dependency: false }
        ]);
    });

    describe('the keys that declare a dependency', () => {
        const dependency = (key: string, target: string, anchor: string | null = null): LinkEdge =>
            ({ ...internal(target, anchor), origin: `frontmatter:${key}`, dependency: true });

        it('reads each of them, one value or a list, and no other key', () => {
            expect(extract('', NOTE, { needs: 'b.md', uses: ['/specs/c.md', 'kb:home/content/d.md'], other: 'e.md' }, ['needs', 'uses'])).toEqual([
                dependency('needs', 'content/notes/b.md'),
                dependency('uses', 'content/specs/c.md'),
                { targetKb: 'home', target: 'content/d.md', anchor: null, origin: 'frontmatter:uses', state: 'kb', dependency: true }
            ]);
        });

        it('takes a wiki link as a path from the content root, the same document as a relative path', () => {
            const [relative] = extract('', NOTE, { needs: '../specs/c.md' }, ['needs']);
            const [wiki] = extract('', NOTE, { needs: '[[specs/c]]' }, ['needs']);

            expect(relative).toEqual(dependency('needs', 'content/specs/c.md'));
            expect(wiki).toEqual(relative);
        });

        it('takes a wiki link of a mirrored document from its repository folder', () => {
            expect(extract('', MIRRORED, { needs: '[[docs/other#Why|the other]]' }, ['needs']))
                .toEqual([dependency('needs', 'mirror/homelab-apps/docs/other.md', 'Why')]);
        });

        it('ignores what is not a string', () => {
            // `[[specs/c]]` without quotes is a list in a list to YAML.
            expect(extract('', NOTE, { needs: [3, null, { path: 'b.md' }, ['specs/c']], uses: true }, ['needs', 'uses', 'absent'])).toEqual([]);
        });

        it('keeps a link in the body to the same document apart', () => {
            expect(extract('[b](b.md)', NOTE, { needs: 'b.md' }, ['needs'])).toEqual([internal('content/notes/b.md'), dependency('needs', 'content/notes/b.md')]);
        });

        it('makes one dependency of `superseded_by` when that is one of them', () => {
            expect(extract('', NOTE, { superseded_by: 'b.md' }, ['superseded_by'])).toEqual([dependency('superseded_by', 'content/notes/b.md')]);
        });
    });

    it('makes no edge of a link to a heading of the same document', () => {
        expect(extract('[a](#why)')).toEqual([]);
    });
});
