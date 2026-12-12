import { describe, expect, it } from 'vitest';
import type { GraphNode } from '../model/GraphNode.js';
import { DocumentSearch } from './DocumentSearch.js';

const doc = (id: string, docId: string, title?: string): GraphNode => ({ id, kind: 'doc', kb: 'development', docId, title });

const nodes: GraphNode[] = [
    doc('1', 'specs/mqtt-topics.md', 'Broker layout'),
    doc('2', 'plans/rollout.md', 'MQTT rollout'),
    doc('3', 'notes/untitled.md'),
    { id: '4', kind: 'missing', kb: 'development', docId: 'mqtt-gone.md' },
    { id: 'kb:loxone', kind: 'hidden', kb: 'loxone' }
];

const search = new DocumentSearch();
const ids = (query: string) => search.find(nodes, query).map(node => node.id);

describe('DocumentSearch', () => {
    it('finds documents by title or path, a title match first, and nothing but documents', () => {
        expect(ids('mqtt')).toEqual(['2', '1']);
        expect(ids('untitled')).toEqual(['3']);
    });

    it('needs every word, in the title or the path, whatever the case', () => {
        expect(ids('BROKER topics')).toEqual(['1']);
        expect(ids('broker rollout')).toEqual([]);
    });

    it('finds nothing for a blank query', () => {
        expect(ids('  ')).toEqual([]);
    });

    it('calls a document by its title, else its path, else its id', () => {
        expect(search.label(nodes[0])).toBe('Broker layout');
        expect(search.label(nodes[2])).toBe('notes/untitled.md');
        expect(search.label(nodes[4])).toBe('kb:loxone');
    });
});
