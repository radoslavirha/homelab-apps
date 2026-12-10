import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Core, CytoscapeOptions } from 'cytoscape';
import type { GraphView } from '../model/GraphView.js';
import { CytoscapeRenderer } from './CytoscapeRenderer.js';

/** jsdom has no canvas: the real Cytoscape runs headless, and the test keeps the instance. */
const { created } = vi.hoisted(() => ({ created: [] as Core[] }));
vi.mock('cytoscape', async importOriginal => {
    const real = (await importOriginal<{ default: (options: CytoscapeOptions) => Core }>()).default;
    return {
        default: (options: CytoscapeOptions) => {
            const cy = real({ ...options, container: undefined, headless: true, styleEnabled: true });
            created.push(cy);
            return cy;
        }
    };
});

const view: GraphView = {
    nodes: [
        { id: 'a', kind: 'doc', kb: 'development', docId: 'a.md', title: 'A' },
        { id: 'b', kind: 'doc', kb: 'development', docId: 'b.md' },
        { id: 'gone', kind: 'missing', kb: 'development', docId: 'gone.md' },
        { id: 'kb:loxone', kind: 'hidden', kb: 'loxone' }
    ],
    edges: [
        { source: 'a', target: 'b', count: 1 },
        { source: 'a', target: 'gone', count: 2 },
        { source: 'b', target: 'kb:loxone', count: 1 }
    ]
};

const mounted = () => {
    const renderer = new CytoscapeRenderer();
    renderer.mount(document.createElement('div'));
    return { renderer, cy: created[created.length - 1] };
};

afterEach(() => {
    created.length = 0;
});

describe('CytoscapeRenderer', () => {
    it('draws the nodes with their kind as class and a label, and the edges', () => {
        const { renderer, cy } = mounted();
        renderer.render(view);

        expect(cy.nodes().map(node => [node.id(), node.data('label'), node.classes()])).toEqual([
            ['a', 'A', ['doc']],
            ['b', 'b.md', ['doc']],
            ['gone', 'gone.md (missing)', ['missing']],
            ['kb:loxone', 'loxone (no access)', ['hidden']]
        ]);
        expect(cy.edges().map(edge => [edge.source().id(), edge.target().id(), edge.data('count')])).toEqual([
            ['a', 'b', 1],
            ['a', 'gone', 2],
            ['b', 'kb:loxone', 1]
        ]);
    });

    it('replaces what is drawn on the next render', () => {
        const { renderer, cy } = mounted();
        renderer.render(view);
        renderer.render({ nodes: [view.nodes[0]], edges: [] });

        expect(cy.nodes().map(node => node.id())).toEqual(['a']);
        expect(cy.edges()).toHaveLength(0);
    });

    it('marks one node selected at a time', () => {
        const { renderer, cy } = mounted();
        renderer.render(view);
        renderer.select('a');
        renderer.select('b');

        expect(cy.nodes('.selected').map(node => node.id())).toEqual(['b']);
        renderer.select(undefined);
        expect(cy.nodes('.selected')).toHaveLength(0);
    });

    it('reports a tap on a node with its id and a tap on the background with none', () => {
        const { renderer, cy } = mounted();
        const handler = vi.fn();
        renderer.onNodeTap(handler);
        renderer.render(view);

        cy.getElementById('a').emit('tap');
        cy.emit('tap');

        expect(handler.mock.calls).toEqual([['a'], [undefined]]);
    });

    it('does nothing before mount or after destroy', () => {
        const renderer = new CytoscapeRenderer();
        expect(() => renderer.render(view)).not.toThrow();
        expect(() => renderer.select('a')).not.toThrow();

        const { renderer: live, cy } = mounted();
        live.destroy();
        expect(cy.destroyed()).toBe(true);
        expect(() => live.render(view)).not.toThrow();
    });
});
