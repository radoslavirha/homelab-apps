import { describe, expect, it } from 'vitest';
import type { GraphModel } from '../model/GraphModel.js';
import { GraphFilter } from './GraphFilter.js';

const model: GraphModel = {
    knowledgeBases: [
        { id: 'dev', linkId: 'development', level: 'READER', source: 'GIT' },
        { id: 'home', linkId: 'homelab', level: 'ADMIN', source: 'GIT' }
    ],
    nodes: [
        { id: 'a', kind: 'doc', kb: 'development', metadata: { type: 'spec' } },
        { id: 'b', kind: 'doc', kb: 'development', metadata: { type: 'note' } },
        { id: 'c', kind: 'doc', kb: 'homelab' },
        { id: 'gone', kind: 'missing', kb: 'development', docId: 'gone.md' },
        { id: 'kb:loxone', kind: 'hidden', kb: 'loxone' }
    ],
    edges: [
        { source: 'a', target: 'b', count: 1 },
        { source: 'a', target: 'gone', count: 1 },
        { source: 'b', target: 'kb:loxone', count: 2 },
        { source: 'c', target: 'a', count: 1 }
    ]
};

const ids = (view: { nodes: readonly { id: string }[] }) => view.nodes.map(node => node.id);

const filter = new GraphFilter();

describe('GraphFilter', () => {
    describe('apply', () => {
        it('draws everything with no filter and hidden nodes shown', () => {
            const view = filter.apply(model, { facets: [], showHidden: true, showExternal: false });
            expect(ids(view)).toEqual(['a', 'b', 'c', 'gone', 'kb:loxone']);
            expect(view.edges).toHaveLength(4);
        });

        it('draws a node that is not a document and has no links while no filter is set', () => {
            const lone = { ...model, nodes: [...model.nodes, { id: 'kb:alone', kind: 'hidden' as const, kb: 'alone' }] };
            expect(ids(filter.apply(lone, { facets: [], showHidden: true, showExternal: false }))).toContain('kb:alone');
            expect(ids(filter.apply(lone, { kb: 'development', facets: [], showHidden: true, showExternal: false }))).not.toContain('kb:alone');
        });

        it('leaves hidden nodes and their edges out when they are not shown', () => {
            const view = filter.apply(model, { facets: [], showHidden: false, showExternal: false });
            expect(ids(view)).toEqual(['a', 'b', 'c', 'gone']);
            expect(view.edges.map(edge => edge.target)).toEqual(['b', 'gone', 'a']);
        });

        it('keeps the documents of one knowledge base and the nodes they link to that are not documents', () => {
            const view = filter.apply(model, { kb: 'development', facets: [], showHidden: true, showExternal: false });
            expect(ids(view)).toEqual(['a', 'b', 'gone', 'kb:loxone']);
            expect(view.edges).toHaveLength(3);
        });

        it('treats a facet selection as filtering, so unlinked missing nodes go', () => {
            const picked = [{ source: 'metadata' as const, key: 'type', values: ['spec'] }];
            const view = filter.apply(model, { facets: picked, showHidden: true, showExternal: false });
            expect(ids(view)).toContain('gone');
            expect(ids(view)).not.toContain('kb:alone');
        });
    });

    describe('external nodes', () => {
        const url = 'https://example.test/a';
        const linking: GraphModel = {
            ...model,
            nodes: [...model.nodes, { id: url, kind: 'external', in: 1 }],
            edges: [...model.edges, { source: 'b', target: url, count: 1 }]
        };

        it('draws them and their edges only when shown', () => {
            expect(ids(filter.apply(linking, { facets: [], showHidden: true, showExternal: false }))).not.toContain(url);
            const view = filter.apply(linking, { facets: [], showHidden: true, showExternal: true });
            expect(ids(view)).toContain(url);
            expect(view.edges).toHaveLength(5);
        });

        it('draws one only while a drawn document links to it', () => {
            expect(ids(filter.apply(linking, { facets: [{ source: 'metadata', key: 'type', values: ['note'] }], showHidden: true, showExternal: true }))).toContain(url);
            expect(ids(filter.apply(linking, { kb: 'homelab', facets: [], showHidden: true, showExternal: true }))).not.toContain(url);
            const unlinked = { ...linking, edges: model.edges };
            expect(ids(filter.apply(unlinked, { facets: [], showHidden: true, showExternal: true }))).not.toContain(url);
        });
    });

    describe('options', () => {
        it('offers the readable knowledge bases, sorted, and only the facets that list their values', () => {
            const facets = [
                { source: 'metadata' as const, key: 'type', distinct: 2, values: ['spec', 'note'] },
                { source: 'computed' as const, key: 'path', distinct: 900 }
            ];
            expect(filter.options(model, facets)).toEqual({ kbs: ['development', 'homelab'], facets: [facets[0]] });
        });

        it('leaves out a facet without any value to pick', () => {
            const facets = [{ source: 'metadata' as const, key: 'owner', distinct: 1, values: [] }];
            expect(filter.options(model, facets).facets).toEqual([]);
        });
    });

    describe('offered', () => {
        const options = { kbs: ['development'], facets: [{ source: 'metadata' as const, key: 'type', distinct: 2, values: ['spec', 'note'] }] };

        it('keeps what is offered and the switches', () => {
            const value = { kb: 'development', facets: [{ source: 'metadata' as const, key: 'type', values: ['note'] }], showHidden: false, showExternal: true };
            expect(filter.offered(value, options)).toEqual(value);
        });

        it('drops a knowledge base, a key, a source and a value that are not', () => {
            expect(filter.offered({
                ...GraphFilter.NONE,
                kb: 'gone',
                facets: [
                    { source: 'metadata', key: 'type', values: ['gone', 'spec'] },
                    { source: 'computed', key: 'type', values: ['spec'] },
                    { source: 'metadata', key: 'gone', values: ['spec'] }
                ]
            }, options)).toEqual({ ...GraphFilter.NONE, kb: undefined, facets: [{ source: 'metadata', key: 'type', values: ['spec'] }] });
        });

        it('drops a key left with no offered value', () => {
            expect(filter.offeredFacets([{ source: 'metadata', key: 'type', values: ['gone'] }], options.facets)).toEqual([]);
        });
    });

    describe('filterParams', () => {
        it('writes one source.key:value per picked value', () => {
            expect(filter.filterParams([
                { source: 'metadata', key: 'type', values: ['spec', 'note'] },
                { source: 'computed', key: 'area', values: ['specs'] }
            ])).toEqual(['metadata.type:spec', 'metadata.type:note', 'computed.area:specs']);
        });
    });

    describe('select', () => {
        const picked = [{ source: 'metadata' as const, key: 'type', values: ['spec'] }];

        it('replaces the values of a key and keeps the others', () => {
            expect(filter.select(picked, 'metadata', 'type', ['note'])).toEqual([{ source: 'metadata', key: 'type', values: ['note'] }]);
            expect(filter.select(picked, 'computed', 'type', ['x'])).toHaveLength(2);
        });

        it('drops a key left with no value', () => {
            expect(filter.select(picked, 'metadata', 'type', [])).toEqual([]);
        });
    });
});
