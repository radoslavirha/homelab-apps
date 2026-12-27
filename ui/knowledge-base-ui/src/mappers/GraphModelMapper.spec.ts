import { describe, expect, it } from 'vitest';
import { GraphModelMapper } from './GraphModelMapper.js';

describe('GraphModelMapper', () => {
    it('maps the knowledge bases with their source block', () => {
        const model = new GraphModelMapper().toModel(
            {
                knowledgeBases: [
                    {
                        id: 'development',
                        linkId: 'development',
                        level: 'READER',
                        layout: 'OKF_V0_3',
                        source: 'GIT',
                        git: { webUrl: 'https://github.com/jdoe/kb', branch: 'main', contentRoot: 'content/' }
                    },
                    { id: 'home', linkId: 'homelab', level: 'ADMIN', source: 'GIT' }
                ]
            },
            { nodes: [], links: [], orphans: [], hubs: [] }
        );

        expect(model.knowledgeBases).toStrictEqual([
            {
                id: 'development',
                linkId: 'development',
                level: 'READER',
                layout: 'OKF_V0_3',
                source: 'GIT',
                git: { webUrl: 'https://github.com/jdoe/kb', branch: 'main', contentRoot: 'content/' }
            },
            { id: 'home', linkId: 'homelab', level: 'ADMIN', layout: undefined, source: 'GIT', git: undefined }
        ]);
    });

    it('maps nodes and turns links into edges', () => {
        const model = new GraphModelMapper().toModel(
            { knowledgeBases: [] },
            {
                nodes: [
                    { id: 'kb:development/content/a.md', kind: 'doc', kb: 'development', docId: 'content/a.md', title: 'A', metadata: { type: 'spec' } },
                    { id: 'kb:loxone', kind: 'hidden', kb: 'loxone' },
                    { id: 'https://example.test/a', kind: 'external', in: 1 }
                ],
                links: [{ source: 'kb:development/content/a.md', target: 'kb:loxone', count: 2 }],
                orphans: [],
                hubs: []
            }
        );

        expect(model.nodes[0]).toMatchObject({ docId: 'content/a.md', title: 'A', metadata: { type: 'spec' } });
        expect(model.nodes[1]).toMatchObject({ id: 'kb:loxone', kind: 'hidden', title: undefined });
        expect(model.nodes[2]).toMatchObject({ id: 'https://example.test/a', kind: 'external', kb: undefined, in: 1 });
        expect(model.edges).toEqual([{ source: 'kb:development/content/a.md', target: 'kb:loxone', count: 2 }]);
    });

    it('maps facets to their value texts, unset when the API lists none', () => {
        const facets = new GraphModelMapper().toFacets({
            facets: [
                { source: 'metadata', key: 'type', distinct: 2, values: [{ value: 'spec', documents: 3 }, { value: 'note', documents: 1 }] },
                { source: 'computed', key: 'path', distinct: 900, values: null }
            ]
        });

        expect(facets).toEqual([
            { source: 'metadata', key: 'type', distinct: 2, values: ['spec', 'note'] },
            { source: 'computed', key: 'path', distinct: 900, values: undefined }
        ]);
    });

    it('leaves out the values the API refuses as a filter, the empty and the blank ones', () => {
        const facets = new GraphModelMapper().toFacets({
            facets: [
                { source: 'metadata', key: 'owner', distinct: 3, values: [{ value: 'jdoe', documents: 1 }, { value: '', documents: 1 }, { value: '  ', documents: 1 }] }
            ]
        });

        expect(facets[0]?.values).toEqual(['jdoe']);
    });
});
