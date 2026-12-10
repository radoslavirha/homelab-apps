import { describe, expect, it } from 'vitest';
import { GraphModelMapper } from './GraphModelMapper.js';

describe('GraphModelMapper', () => {
    it('maps the knowledge bases, turning null into unset', () => {
        const model = new GraphModelMapper().toModel(
            {
                knowledgeBases: [{
                    id: 'development',
                    linkId: 'development',
                    level: 'READER',
                    repository: null,
                    branch: null,
                    contentRoot: 'content/',
                    mirrorRoot: null,
                    webUrl: null
                }]
            },
            { nodes: [], links: [], orphans: [], hubs: [] }
        );

        expect(model.knowledgeBases).toStrictEqual([{
            id: 'development',
            linkId: 'development',
            level: 'READER',
            repository: undefined,
            branch: undefined,
            contentRoot: 'content/',
            mirrorRoot: undefined,
            webUrl: undefined
        }]);
    });

    it('maps nodes and turns links into edges', () => {
        const model = new GraphModelMapper().toModel(
            { knowledgeBases: [] },
            {
                nodes: [
                    { id: 'kb:development/content/a.md', kind: 'doc', kb: 'development', path: 'content/a.md', title: 'A', type: null, area: 'specs' },
                    { id: 'kb:loxone', kind: 'hidden', kb: 'loxone' }
                ],
                links: [{ source: 'kb:development/content/a.md', target: 'kb:loxone', count: 2 }],
                orphans: [],
                hubs: []
            }
        );

        expect(model.nodes[0]).toMatchObject({ path: 'content/a.md', title: 'A', type: undefined, area: 'specs' });
        expect(model.nodes[1]).toMatchObject({ id: 'kb:loxone', kind: 'hidden', title: undefined });
        expect(model.edges).toEqual([{ source: 'kb:development/content/a.md', target: 'kb:loxone', count: 2 }]);
    });
});
