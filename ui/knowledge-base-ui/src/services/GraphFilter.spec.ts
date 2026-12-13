import { describe, expect, it } from 'vitest';
import type { GraphModel } from '../model/GraphModel.js';
import { GraphFilter } from './GraphFilter.js';

const model: GraphModel = {
    knowledgeBases: [
        { id: 'dev', linkId: 'development', level: 'READER', source: 'GIT' },
        { id: 'home', linkId: 'homelab', level: 'ADMIN', source: 'GIT' }
    ],
    nodes: [
        { id: 'a', kind: 'doc', kb: 'development', area: 'specs', type: 'spec' },
        { id: 'b', kind: 'doc', kb: 'development', area: 'notes', type: 'note' },
        { id: 'c', kind: 'doc', kb: 'homelab', area: 'specs' },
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
            const view = filter.apply(model, { showHidden: true, showExternal: false });
            expect(ids(view)).toEqual(['a', 'b', 'c', 'gone', 'kb:loxone']);
            expect(view.edges).toHaveLength(4);
        });

        it('draws a node that is not a document and has no links while no filter is set', () => {
            const lone = { ...model, nodes: [...model.nodes, { id: 'kb:alone', kind: 'hidden' as const, kb: 'alone' }] };
            expect(ids(filter.apply(lone, { showHidden: true, showExternal: false }))).toContain('kb:alone');
            expect(ids(filter.apply(lone, { kb: 'development', showHidden: true, showExternal: false }))).not.toContain('kb:alone');
        });

        it('leaves hidden nodes and their edges out when they are not shown', () => {
            const view = filter.apply(model, { showHidden: false, showExternal: false });
            expect(ids(view)).toEqual(['a', 'b', 'c', 'gone']);
            expect(view.edges.map(edge => edge.target)).toEqual(['b', 'gone', 'a']);
        });

        it('keeps the documents of one knowledge base and the nodes they link to that are not documents', () => {
            const view = filter.apply(model, { kb: 'development', showHidden: true, showExternal: false });
            expect(ids(view)).toEqual(['a', 'b', 'gone', 'kb:loxone']);
            expect(view.edges).toHaveLength(3);
        });

        it('filters by area and type together', () => {
            expect(ids(filter.apply(model, { area: 'specs', showHidden: true, showExternal: false }))).toEqual(['a', 'c', 'gone']);
            expect(ids(filter.apply(model, { area: 'specs', type: 'spec', showHidden: true, showExternal: false }))).toEqual(['a', 'gone']);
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
            expect(ids(filter.apply(linking, { showHidden: true, showExternal: false }))).not.toContain(url);
            const view = filter.apply(linking, { showHidden: true, showExternal: true });
            expect(ids(view)).toContain(url);
            expect(view.edges).toHaveLength(5);
        });

        it('draws one only while a drawn document links to it', () => {
            expect(ids(filter.apply(linking, { type: 'note', showHidden: true, showExternal: true }))).toContain(url);
            expect(ids(filter.apply(linking, { kb: 'homelab', showHidden: true, showExternal: true }))).not.toContain(url);
            const unlinked = { ...linking, edges: model.edges };
            expect(ids(filter.apply(unlinked, { showHidden: true, showExternal: true }))).not.toContain(url);
        });
    });

    describe('options', () => {
        it('offers the readable knowledge bases and the documents\' areas and types, sorted', () => {
            expect(filter.options(model)).toEqual({
                kbs: ['development', 'homelab'],
                areas: ['notes', 'specs'],
                types: ['note', 'spec']
            });
        });
    });
});
