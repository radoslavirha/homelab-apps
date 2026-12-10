import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { type LinkEdge, LinkExtractorService } from './LinkExtractorService.js';

const NOTE = 'content/notes/a.md';
const MIRRORED = 'mirror/homelab-apps/docs/guide.md';
const ROOTS = { contentRoot: 'content/', mirrorRoot: 'mirror/' };

describe('LinkExtractorService', () => {
    let service: LinkExtractorService;

    const extract = (body: string, id: string = NOTE, frontmatter: Record<string, unknown> = {}): LinkEdge[] =>
        service.extract({ id, body, frontmatter, roots: ROOTS });
    const internal = (target: string, anchor: string | null = null): LinkEdge =>
        ({ targetKb: null, target, anchor, origin: 'body', state: 'internal' });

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
            { targetKb: 'home', target: 'content/c.md', anchor: null, origin, state: 'kb' }
        ]);
    });

    it('makes no edge of a link to a heading of the same document', () => {
        expect(extract('[a](#why)')).toEqual([]);
    });
});
