import { describe, expect, it } from 'vitest';
import type { GraphModel } from '../model/GraphModel.js';
import { DeadLinkList } from './DeadLinkList.js';

const model: GraphModel = {
    knowledgeBases: [],
    nodes: [
        { id: 'b', kind: 'doc', kb: 'development', docId: 'b.md' },
        { id: 'a', kind: 'doc', kb: 'development', docId: 'a.md' },
        { id: 'y', kind: 'missing', kb: 'loxone', docId: 'y.md', reason: 'unknown-kb' },
        { id: 'x', kind: 'missing', kb: 'development', docId: 'x.md', reason: 'missing' }
    ],
    edges: [
        { source: 'b', target: 'x', count: 1 },
        { source: 'a', target: 'y', count: 1 },
        { source: 'a', target: 'x', count: 2 },
        { source: 'a', target: 'b', count: 1 },
        { source: 'gone-source', target: 'x', count: 1 }
    ]
};

describe('DeadLinkList', () => {
    it('lists the links to missing nodes with their reason, ordered by source and target', () => {
        const links = new DeadLinkList().collect(model);

        expect(links.map(({ source, target, reason }) => [source.id, target.id, reason])).toEqual([
            ['a', 'x', 'missing'],
            ['a', 'y', 'unknown-kb'],
            ['b', 'x', 'missing']
        ]);
    });
});
