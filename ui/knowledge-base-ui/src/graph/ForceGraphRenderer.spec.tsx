import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ForceGraphProps } from 'react-force-graph-2d';
import type { GraphView } from '../model/GraphView.js';
import type { ForceLink } from './ForceLink.js';
import type { ForceNode } from './ForceNode.js';
import { ForceGraphRenderer } from './ForceGraphRenderer.js';
import { GraphTheme } from './GraphTheme.js';

// The root is rendered outside Testing Library's render, so act() needs the flag itself.
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

/** jsdom has no canvas: the force graph is a stub that keeps its props, and the canvas a recorder. */
type Props = ForceGraphProps<ForceNode, ForceLink>;
const { graph } = vi.hoisted(() => ({
    graph: {
        props: undefined as unknown,
        mounted: false,
        zoomToFit: (() => undefined) as (ms?: number, padding?: number) => void
    }
}));
vi.mock('react-force-graph-2d', async () => {
    const { useEffect, useImperativeHandle } = await import('react');
    return {
        default: (props: Props & { ref: unknown }) => {
            graph.props = props;
            useImperativeHandle(props.ref as never, () => ({
                zoomToFit: (ms?: number, padding?: number) => graph.zoomToFit(ms, padding),
                graph2ScreenCoords: (x: number, y: number) => ({ x, y })
            }));
            useEffect(() => {
                graph.mounted = true;
                return () => {
                    graph.mounted = false;
                };
            }, []);
            return null;
        }
    };
});

const props = (): Props => graph.props as Props;
const nodes = (): ForceNode[] => props().graphData?.nodes as ForceNode[];
const node = (id: string): ForceNode => nodes().find(candidate => candidate.id === id) as ForceNode;

/** Records what is drawn: each fill with the fill style, each stroke with its dash. */
const recorder = () => {
    const fills: string[] = [];
    const strokes: { style: string; dash: number[] }[] = [];
    const texts: string[] = [];
    let dash: number[] = [];
    const ctx = {
        fillStyle: '',
        strokeStyle: '',
        lineWidth: 1,
        globalAlpha: 1,
        font: '',
        textAlign: 'left',
        textBaseline: 'top',
        canvas: { width: 800, height: 600 },
        save: vi.fn(),
        restore: vi.fn(),
        beginPath: vi.fn(),
        arc: vi.fn(),
        setTransform: vi.fn(),
        setLineDash: (next: number[]) => { dash = next; },
        fill: () => { fills.push(ctx.fillStyle); },
        stroke: () => { strokes.push({ style: ctx.strokeStyle, dash }); },
        fillRect: vi.fn(),
        strokeRect: vi.fn(),
        fillText: (text: string) => { texts.push(text); },
        measureText: (text: string) => ({ width: text.length * 6 })
    };
    return { ctx: ctx as unknown as CanvasRenderingContext2D, fills, strokes, texts, alpha: () => ctx.globalAlpha };
};

const view: GraphView = {
    kbs: ['development', 'loxone'],
    nodes: [
        { id: 'a', kind: 'doc', kb: 'development', docId: 'specs/a', title: 'A' },
        { id: 'b', kind: 'doc', kb: 'development', docId: 'b' },
        { id: 'gone', kind: 'missing', kb: 'development', docId: 'gone' },
        { id: 'kb:loxone', kind: 'hidden', kb: 'loxone' }
    ],
    edges: [
        { source: 'a', target: 'b', count: 1 },
        { source: 'a', target: 'gone', count: 2 },
        { source: 'b', target: 'kb:loxone', count: 1 }
    ]
};

const theme = new GraphTheme();

const mounted = () => {
    const renderer = new ForceGraphRenderer();
    act(() => renderer.mount(document.createElement('div')));
    return renderer;
};

const at = (x: number, y: number) => {
    for (const [index, candidate] of nodes().entries()) {
        candidate.x = x + index * 100;
        candidate.y = y;
    }
};

/** The system prefers light, unless a test says otherwise. */
const prefersLight = (matches: boolean) => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({ matches, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
};

beforeEach(() => {
    prefersLight(true);
});

afterEach(() => {
    vi.unstubAllGlobals();
    graph.props = undefined;
    graph.zoomToFit = () => undefined;
});

describe('ForceGraphRenderer', () => {
    it('gives the force graph the nodes with a label, knowledge base and degree, and the links', () => {
        const renderer = mounted();
        act(() => renderer.render(view));

        expect(nodes().map(({ id, label, kbIndex, degree }) => [id, label, kbIndex, degree])).toEqual([
            ['a', 'A', 0, 2],
            ['b', 'b', 0, 2],
            ['gone', 'gone (missing)', 0, 1],
            ['kb:loxone', 'loxone (no access)', undefined, 1]
        ]);
        expect(props().graphData?.links).toEqual([
            { source: 'a', target: 'b', count: 1 },
            { source: 'a', target: 'gone', count: 2 },
            { source: 'b', target: 'kb:loxone', count: 1 }
        ]);
    });

    it('replaces the nodes on the next render and keeps the position of those that stay', () => {
        const renderer = mounted();
        act(() => renderer.render(view));
        node('a').x = 10;
        node('a').y = 20;

        act(() => renderer.render({ kbs: view.kbs, nodes: [view.nodes[0]], edges: [] }));

        expect(nodes().map(({ id, x, y }) => [id, x, y])).toEqual([['a', 10, 20]]);
        expect(props().graphData?.links).toEqual([]);
    });

    it('colours documents by knowledge base, missing nodes with a dashed ring and hidden ones grey', () => {
        const renderer = mounted();
        act(() => renderer.render(view));
        const { ctx, fills, strokes } = recorder();

        for (const id of ['a', 'gone', 'kb:loxone']) {
            const drawn = node(id);
            drawn.x = 0;
            drawn.y = 0;
            props().nodeCanvasObject?.(drawn, ctx, 1);
        }

        const light = GraphTheme.LIGHT;
        expect(fills).toEqual([theme.tint(light, 0), light.missing, light.muted]);
        expect(strokes).toEqual([{ style: theme.withAlpha(light.missing, 0.38), dash: [3, 2] }]);
    });

    it('draws the selected node larger, in the highlight colour with a solid ring', () => {
        const renderer = mounted();
        act(() => renderer.render(view));
        act(() => renderer.select('a'));
        const { ctx, fills, strokes } = recorder();
        node('a').x = 0;
        node('a').y = 0;

        props().nodeCanvasObject?.(node('a'), ctx, 2);

        const radiusOf = props().nodeVal as (drawn: ForceNode) => number;
        // The arrows stop at sqrt(nodeVal) * nodeRelSize: the drawn radius.
        expect(Math.sqrt(radiusOf(node('a'))) * (props().nodeRelSize as number)).toBeCloseTo(7);
        expect(Math.sqrt(radiusOf(node('b'))) * (props().nodeRelSize as number)).toBeCloseTo(5);
        expect(fills).toEqual([GraphTheme.LIGHT.highlight]);
        expect(strokes).toEqual([{ style: theme.withAlpha(GraphTheme.LIGHT.highlight, 0.3), dash: [] }]);
        expect(ctx.arc).toHaveBeenCalledWith(0, 0, 7, 0, 2 * Math.PI, false);
        expect(ctx.arc).toHaveBeenCalledWith(0, 0, 8, 0, 2 * Math.PI, false);
    });

    it('follows the dark scheme when the system prefers no light one', () => {
        prefersLight(false);
        mounted();
        expect(props().backgroundColor).toBe(GraphTheme.DARK.background);
    });

    it('reports a tap on a node with its id, and on a link or the background with none', () => {
        const renderer = mounted();
        const handler = vi.fn();
        renderer.onNodeTap(handler);
        act(() => renderer.render(view));

        props().onNodeClick?.(node('a'), new MouseEvent('click'));
        props().onLinkClick?.(props().graphData?.links[0] as ForceLink, new MouseEvent('click'));
        props().onBackgroundClick?.(new MouseEvent('click'));

        expect(handler.mock.calls).toEqual([['a'], [undefined], [undefined]]);
    });

    it('dims all but the hovered node and its neighbours, and their links', () => {
        const renderer = mounted();
        act(() => renderer.render(view));
        act(() => props().onNodeHover?.(node('gone'), null));
        const near = recorder();
        const far = recorder();
        node('a').x = 0;
        node('a').y = 0;
        node('b').x = 0;
        node('b').y = 0;

        props().nodeCanvasObject?.(node('a'), near.ctx, 1);
        props().nodeCanvasObject?.(node('b'), far.ctx, 1);

        expect(near.alpha()).toBe(1);
        expect(far.alpha()).toBe(0.2);
        const [ab, aGone] = props().graphData?.links as ForceLink[];
        const linkColor = props().linkColor as (link: ForceLink) => string;
        expect(linkColor(aGone)).toBe(theme.withAlpha(GraphTheme.LIGHT.highlight, 0.9));
        expect(linkColor(ab)).toBe(theme.withAlpha(GraphTheme.LIGHT.muted, 0.08));
    });

    it('labels nodes only from zoom 1.8 on', () => {
        const renderer = mounted();
        act(() => renderer.render(view));
        at(100, 100);
        const zoomedOut = recorder();
        const zoomedIn = recorder();

        props().onRenderFramePost?.(zoomedOut.ctx, 1);
        props().onRenderFramePost?.(zoomedIn.ctx, 2);

        expect(zoomedOut.texts).toEqual([]);
        expect(zoomedIn.texts.toSorted()).toEqual(['A', 'b', 'gone (missing)', 'loxone (no access)']);
    });

    it('drops labels that find no free side: four sides for six nodes on one spot', () => {
        const renderer = mounted();
        const crowd = ['p', 'q', 'r', 's', 't', 'u'].map(id => ({ id, kind: 'doc' as const, kb: 'development', docId: id }));
        act(() => renderer.render({ kbs: view.kbs, nodes: crowd, edges: [] }));
        for (const drawn of nodes()) {
            drawn.x = 400;
            drawn.y = 300;
        }
        const { ctx, texts } = recorder();

        props().onRenderFramePost?.(ctx, 2);

        expect(texts).toHaveLength(4);
        const chips = vi.mocked(ctx.fillRect).mock.calls.map(([left, top, width, height]) => ({ left, top, right: left + width, bottom: top + height }));
        for (const [index, chip] of chips.entries()) {
            for (const other of chips.slice(index + 1)) {
                const overlaps = chip.left < other.right && other.left < chip.right && chip.top < other.bottom && other.top < chip.bottom;
                expect(overlaps).toBe(false);
            }
        }
    });

    it('zooms to fit once the simulation of a new view settles, not after a drag', () => {
        const renderer = mounted();
        const zoomToFit = vi.fn();
        graph.zoomToFit = zoomToFit;
        act(() => renderer.render(view));

        props().onEngineStop?.();
        props().onEngineStop?.();

        expect(zoomToFit.mock.calls).toEqual([[400, 44]]);
    });

    it('does nothing before mount and unmounts the graph on destroy', async () => {
        const unmounted = new ForceGraphRenderer();
        expect(() => unmounted.render(view)).not.toThrow();
        expect(() => unmounted.select('a')).not.toThrow();

        const renderer = mounted();
        expect(graph.mounted).toBe(true);
        renderer.destroy();
        await act(() => Promise.resolve());

        expect(graph.mounted).toBe(false);
        expect(() => renderer.render(view)).not.toThrow();
    });
});
