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
    const external = (target: string): LinkEdge =>
        ({ targetKb: null, target, anchor: null, origin: 'body', state: 'external' });

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        service = PlatformTest.get<LinkExtractorService>(LinkExtractorService);
    });
    afterEach(PlatformTest.reset);

    it('resolves `/x` from the content root', () => {
        expect(extract('[a](/specs/x/spec.md#why)')).toEqual([internal('content/specs/x/spec.md', 'why')]);
    });

    it('resolves a relative link against the document, decoded and normalised', () => {
        expect(extract('[a](../specs/my%20spec.md) [b](./b.md?plain=1#a%20b) [c](c.md)')).toEqual([
            internal('content/specs/my spec.md'),
            internal('content/notes/b.md', 'a b'),
            internal('content/notes/c.md')
        ]);
    });

    it('resolves a link of a mirrored document inside its repository folder', () => {
        expect(extract('[a](../README.md) [b](/AGENTS.md)', MIRRORED)).toEqual([
            internal('mirror/homelab-apps/README.md'),
            internal('mirror/homelab-apps/AGENTS.md')
        ]);
    });

    it('marks a mirrored link that climbs above its repository folder as outside-mirror', () => {
        expect(extract('[a](../../homelab/README.md)', MIRRORED)).toEqual([
            { targetKb: null, target: 'mirror/homelab/README.md', anchor: null, origin: 'body', state: 'outside-mirror' }
        ]);
    });

    it('takes the read id of a `kb:` link as is', () => {
        expect(extract('[a](kb:development/mirror/homelab-apps/README.md#use)')).toEqual([
            { targetKb: 'development', target: 'mirror/homelab-apps/README.md', anchor: 'use', origin: 'body', state: 'kb' }
        ]);
    });

    it('stores https and mailto links as external URLs, GitHub blob URLs included', () => {
        expect(extract('[a](https://github.com/o/r/blob/main/README.md#x) [b](mailto:jdoe@example.com)')).toEqual([
            external('https://github.com/o/r/blob/main/README.md#x'),
            external('mailto:jdoe@example.com')
        ]);
    });

    it('finds autolinks, bracketed and bare', () => {
        expect(extract('<https://example.com/a> and https://example.com/b')).toEqual([
            external('https://example.com/a'),
            external('https://example.com/b')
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

    it('makes no edge of an image, inline or by reference', () => {
        expect(extract('![a](a.png) ![b][img]\n\n[img]: b.png')).toEqual([]);
    });

    it('ignores a code fence', () => {
        expect(extract('```md\n[a](a.md) https://example.com\n```')).toEqual([]);
    });

    it('ignores an inline code span', () => {
        expect(extract('Write `[a](a.md)` like this.')).toEqual([]);
    });

    it('follows a reference-style link to its definition, once', () => {
        expect(extract('[a][ref] and [again][ref]\n\n[ref]: ../b.md')).toEqual([internal('content/b.md')]);
    });
});
