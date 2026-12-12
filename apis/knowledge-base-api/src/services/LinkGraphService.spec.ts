import { CommonUtils } from '@radoslavirha/utils';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DocumentGraphLinkDTO } from '../storage/postgres/dto/DocumentGraphLinkDTO.js';
import { DocumentGraphNodeDTO } from '../storage/postgres/dto/DocumentGraphNodeDTO.js';
import { LinkGraphService, type LinkGraphInput } from './LinkGraphService.js';

describe('LinkGraphService', () => {
    let service: LinkGraphService;

    const LINK_IDS = [{ kb: 'development', linkId: 'dev' }, { kb: 'home', linkId: 'home-link' }, { kb: 'private', linkId: 'secret' }];
    const node = (externalId: string, overrides: Partial<DocumentGraphNodeDTO> = {}, kb = 'development'): DocumentGraphNodeDTO =>
        CommonUtils.buildModelStrict(DocumentGraphNodeDTO, { kb, externalId, title: externalId, metadata: {}, computed: {}, content: null, ...overrides });
    const link = (sourceId: string, target: string, overrides: Partial<DocumentGraphLinkDTO> = {}): DocumentGraphLinkDTO =>
        CommonUtils.buildModelStrict(DocumentGraphLinkDTO, { sourceKb: 'development', sourceId, targetKb: null, target, state: 'internal', count: 1, targetExists: true, ...overrides });
    const build = (overrides: Partial<LinkGraphInput>): ReturnType<LinkGraphService['build']> => service.build({
        nodes: [], links: [], hiddenLinks: [], linkIds: LINK_IDS, scope: ['development'], hidden: ['private'], include: { metadata: false, snippet: false, external: false }, ...overrides
    });

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        service = PlatformTest.get<LinkGraphService>(LinkGraphService);
    });
    afterEach(PlatformTest.reset);

    it('makes a lean node of each document: title, type, area, distinct degrees and the URLs it links to', () => {
        const graph = build({
            nodes: [node('a.md', { title: 'A', metadata: { type: 'spec' }, computed: { area: 'specs' } }), node('b.md'), node('c.md')],
            links: [
                link('a.md', 'b.md', { count: 2 }),
                link('a.md', 'c.md'),
                link('b.md', 'c.md'),
                link('a.md', 'https://example.test', { state: 'external', targetExists: false, count: 3 })
            ]
        });

        expect(graph.nodes).toEqual([
            { id: 'kb:dev/a.md', kind: 'doc', kb: 'dev', docId: 'a.md', title: 'A', type: 'spec', area: 'specs', in: 0, out: 2, external: 3 },
            { id: 'kb:dev/b.md', kind: 'doc', kb: 'dev', docId: 'b.md', title: 'b.md', type: null, area: null, in: 1, out: 1, external: 0 },
            { id: 'kb:dev/c.md', kind: 'doc', kb: 'dev', docId: 'c.md', title: 'c.md', type: null, area: null, in: 2, out: 0, external: 0 }
        ]);
        expect(graph.links).toEqual([
            { source: 'kb:dev/a.md', target: 'kb:dev/b.md', count: 2 },
            { source: 'kb:dev/a.md', target: 'kb:dev/c.md', count: 1 },
            { source: 'kb:dev/b.md', target: 'kb:dev/c.md', count: 1 }
        ]);
    });

    it('names a target that is not there, with the reason, as a missing node', () => {
        const graph = build({
            nodes: [node('a.md')],
            links: [
                link('a.md', 'gone.md', { targetExists: false }),
                link('a.md', 'x.md', { targetKb: 'nobody', state: 'kb', targetExists: false }),
                link('a.md', 'mirror/x.md', { state: 'outside-mirror', targetExists: false })
            ]
        });

        expect(graph.nodes.slice(1)).toEqual([
            { id: 'kb:dev/gone.md', kind: 'missing', kb: 'dev', docId: 'gone.md', reason: 'missing' },
            { id: 'kb:dev/mirror/x.md', kind: 'missing', kb: 'dev', docId: 'mirror/x.md', reason: 'outside-mirror' },
            { id: 'kb:nobody/x.md', kind: 'missing', kb: 'nobody', docId: 'x.md', reason: 'unknown-kb' }
        ]);
        expect(graph.nodes[0]).toEqual(expect.objectContaining({ out: 3 }));
    });

    it('joins a path and a `kb:` link to the same document into one link, a link to itself being none', () => {
        const graph = build({
            nodes: [node('a.md'), node('b.md')],
            links: [
                link('a.md', 'b.md'),
                link('a.md', 'b.md', { targetKb: 'dev', state: 'kb', count: 2 }),
                link('a.md', 'a.md')
            ]
        });

        expect(graph.links).toEqual([{ source: 'kb:dev/a.md', target: 'kb:dev/b.md', count: 3 }]);
        expect(graph.orphans).toEqual([]);
    });

    it('shows a knowledge base the caller may not read as one opaque node, wherever a link meets it', () => {
        const graph = build({
            nodes: [node('a.md'), node('b.md')],
            links: [
                link('a.md', 'x.md', { targetKb: 'secret', state: 'kb', targetExists: true }),
                link('b.md', 'y.md', { targetKb: 'secret', state: 'kb', targetExists: false })
            ],
            hiddenLinks: [
                link('p.md', 'b.md', { sourceKb: 'private', targetKb: 'dev', state: 'kb' }),
                // Not into this graph: a missing target, an unreadable one, a path in its own knowledge base.
                link('p.md', 'gone.md', { sourceKb: 'private', targetKb: 'dev', state: 'kb', targetExists: false }),
                link('p.md', 'q.md', { sourceKb: 'private' }),
                link('p.md', 'z.md', { sourceKb: 'private', targetKb: 'home-link', state: 'kb' })
            ]
        });

        expect(graph.nodes.slice(2)).toEqual([{ id: 'kb:secret', kind: 'hidden', kb: 'secret' }]);
        expect(graph.links).toEqual([
            { source: 'kb:dev/a.md', target: 'kb:secret', count: 1 },
            { source: 'kb:dev/b.md', target: 'kb:secret', count: 1 },
            { source: 'kb:secret', target: 'kb:dev/b.md', count: 1 }
        ]);
        expect(graph.nodes[1]).toEqual(expect.objectContaining({ in: 1, out: 1 }));
    });

    it('leaves out a link to a readable knowledge base outside the scope', () => {
        const graph = build({
            nodes: [node('a.md')],
            links: [link('a.md', 'c.md', { targetKb: 'home-link', state: 'kb' }), link('a.md', 'gone.md', { targetKb: 'home-link', state: 'kb', targetExists: false })]
        });

        expect(graph.nodes.map((entry) => entry.id)).toEqual(['kb:dev/a.md', 'kb:home-link/gone.md']);
        expect(graph.nodes[1]).toMatchObject({ kind: 'missing', reason: 'missing' });
        expect(graph.links.map((entry) => `${entry.source}>${entry.target}`)).toEqual(['kb:dev/a.md>kb:home-link/gone.md']);
        expect(graph.orphans).toEqual([]);
    });

    it('names a document in a second knowledge base by its link id', () => {
        const graph = build({
            scope: ['development', 'home'],
            nodes: [node('a.md'), node('c.md', {}, 'home')],
            links: [link('a.md', 'c.md', { targetKb: 'home-link', state: 'kb' }), link('c.md', 'a.md', { sourceKb: 'home', targetKb: 'dev', state: 'kb' })]
        });

        expect(graph.nodes.map((entry) => entry.id)).toEqual(['kb:dev/a.md', 'kb:home-link/c.md']);
        expect(graph.links.map((entry) => `${entry.source}>${entry.target}`)).toEqual(['kb:dev/a.md>kb:home-link/c.md', 'kb:home-link/c.md>kb:dev/a.md']);
    });

    it('lists the documents with no link in or out as orphans, a link to a missing document making one a non-orphan', () => {
        const graph = build({
            nodes: [node('a.md'), node('b.md'), node('lonely.md')],
            links: [link('a.md', 'gone.md', { targetExists: false })]
        });

        expect(graph.orphans).toEqual(['kb:dev/b.md', 'kb:dev/lonely.md']);
    });

    it('lists the ten most linked-to documents, most first, ties by id, none without a link in', () => {
        const targets = Array.from({ length: 12 }, (_value, index) => `t${String(index).padStart(2, '0')}.md`);
        const sources = ['s1.md', 's2.md'];
        const graph = build({
            nodes: [...targets, ...sources].map((id) => node(id)),
            links: [
                ...targets.map((target) => link('s1.md', target)),
                link('s2.md', 't05.md')
            ]
        });

        expect(graph.hubs).toHaveLength(10);
        expect(graph.hubs[0]).toEqual({ id: 'kb:dev/t05.md', in: 2 });
        expect(graph.hubs.slice(1, 3)).toEqual([{ id: 'kb:dev/t00.md', in: 1 }, { id: 'kb:dev/t01.md', in: 1 }]);
        expect(graph.hubs.map((hub) => hub.id)).not.toContain('kb:dev/s1.md');
    });

    describe('include', () => {
        const external = { metadata: false, snippet: false, external: true };
        const url = (sourceId: string, target: string, overrides: Partial<DocumentGraphLinkDTO> = {}): DocumentGraphLinkDTO =>
            link(sourceId, target, { state: 'external', targetExists: false, ...overrides });

        it('adds one node per distinct URL and one link per document and URL, leaving the documents\' figures as without it', () => {
            expect.assertions(5);

            const input = {
                nodes: [node('a.md'), node('b.md'), node('c.md')],
                links: [
                    url('a.md', 'https://z.test/page#part', { count: 3 }),
                    url('a.md', 'mailto:jdoe@example.test'),
                    link('b.md', 'gone.md', { targetExists: false }),
                    url('b.md', 'https://z.test/page#part')
                ]
            };
            const plain = build(input);
            const graph = build({ ...input, include: external });

            expect(graph.nodes).toEqual([
                ...plain.nodes,
                { id: 'https://z.test/page#part', kind: 'external', in: 2 },
                { id: 'mailto:jdoe@example.test', kind: 'external', in: 1 }
            ]);
            expect(graph.links).toEqual([
                { source: 'kb:dev/a.md', target: 'https://z.test/page#part', count: 3 },
                { source: 'kb:dev/a.md', target: 'mailto:jdoe@example.test', count: 1 },
                { source: 'kb:dev/b.md', target: 'kb:dev/gone.md', count: 1 },
                { source: 'kb:dev/b.md', target: 'https://z.test/page#part', count: 1 }
            ]);
            expect(graph.orphans).toEqual(['kb:dev/a.md', 'kb:dev/c.md']);
            expect(graph.hubs).toEqual(plain.hubs);
            expect(plain.links).toEqual([{ source: 'kb:dev/b.md', target: 'kb:dev/gone.md', count: 1 }]);
        });

        it('makes no URL node for a link of a document outside the graph, one of a hidden knowledge base included', () => {
            const graph = build({
                nodes: [node('a.md')],
                links: [url('away.md', 'https://away.test')],
                hiddenLinks: [url('p.md', 'https://private.test', { sourceKb: 'private' })],
                include: external
            });

            expect(graph.nodes.map((entry) => entry.id)).toEqual(['kb:dev/a.md']);
            expect(graph.links).toEqual([]);
        });

        it('adds the metadata and computed fields on request', () => {
            const graph = build({
                nodes: [node('a.md', { metadata: { type: 'spec', status: 'draft' }, computed: { area: 'specs' } })],
                include: { metadata: true, snippet: false, external: false }
            });

            expect(graph.nodes[0]).toEqual(expect.objectContaining({ metadata: { type: 'spec', status: 'draft' }, computed: { area: 'specs' } }));
            expect(graph.nodes[0]).not.toHaveProperty('snippet');
        });

        it('gives the frontmatter description as the snippet when there is one', () => {
            const graph = build({
                nodes: [node('a.md', { metadata: { description: '  Why   the\nprobe fails ' }, content: '---\ndescription: x\n---\n# A\nbody' })],
                include: { metadata: false, snippet: true, external: false }
            });

            expect(graph.nodes[0]).toEqual(expect.objectContaining({ snippet: 'Why the probe fails' }));
            expect(graph.nodes[0]).not.toHaveProperty('metadata');
        });

        it('gives the start of the body after the frontmatter and the title heading otherwise, cut at 200 characters', () => {
            const graph = build({
                nodes: [
                    node('a.md', { content: '---\ntype: spec\n---\n\n# A\n\nFirst   line\nsecond line' }),
                    node('b.md', { content: 'No heading here.' }),
                    node('c.md', { content: `# C\n${'word '.repeat(80)}` }),
                    node('d.md', { content: '# Only a title' }),
                    node('e.md', { content: null })
                ],
                include: { metadata: false, snippet: true, external: false }
            });
            const snippets = graph.nodes.map((entry) => entry.snippet);

            expect(snippets.slice(0, 2)).toEqual(['First line second line', 'No heading here.']);
            expect(snippets[2]).toHaveLength(200);
            expect(snippets.slice(3)).toEqual(['', '']);
        });
    });
});
