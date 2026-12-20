import { describe, expect, it } from 'vitest';
import type { GraphNode } from '../model/GraphNode.js';
import { NodeFields } from './NodeFields.js';

const nodeFields = new NodeFields();

const node = (overrides: Partial<GraphNode> = {}): GraphNode => ({ id: 'a', kind: 'doc', ...overrides });

describe('NodeFields', () => {
    describe('entries', () => {
        it('prefixes each field with its source', () => {
            expect(nodeFields.entries(node({ metadata: { type: 'spec' }, computed: { area: 'infra' } }))).toEqual([
                { name: 'metadata.type', value: 'spec' },
                { name: 'computed.area', value: 'infra' }
            ]);
        });

        it('keeps strings, numbers and booleans as text', () => {
            expect(nodeFields.entries(node({ metadata: { s: 'x', n: 3, b: false } }))).toEqual([
                { name: 'metadata.s', value: 'x' },
                { name: 'metadata.n', value: '3' },
                { name: 'metadata.b', value: 'false' }
            ]);
        });

        it('skips arrays, objects and null', () => {
            expect(nodeFields.entries(node({ metadata: { a: ['x'], o: { k: 1 }, z: null, ok: 'y' } }))).toEqual([
                { name: 'metadata.ok', value: 'y' }
            ]);
        });

        it('returns nothing when the node has no metadata or computed', () => {
            expect(nodeFields.entries(node())).toEqual([]);
            expect(nodeFields.entries(node({ metadata: {}, computed: {} }))).toEqual([]);
        });
    });
});
