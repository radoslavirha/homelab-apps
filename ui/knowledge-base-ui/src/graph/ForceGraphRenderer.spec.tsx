import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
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
        zoomToFit: (() => undefined) as (ms?: number, padding?: number) => void,
        centerAt: (() => undefined) as (x?: number, y?: number, ms?: number) => void,
        zoom: (() => 1) as (scale?: number, ms?: number) => unknown,
        box: null as { x: [number, number]; y: [number, number] } | null
    }
}));
vi.mock('react-force-graph-2d', async () => {
    const { createElement, useEffect, useImperativeHandle } = await import('react');
    return {
        default: (props: Props & { ref: unknown }) => {
            graph.props = props;
            useImperativeHandle(props.ref as never, () => ({
                zoomToFit: (ms?: number, padding?: number) => graph.zoomToFit(ms, padding),
                centerAt: (x?: number, y?: number, ms?: number) => graph.centerAt(x, y, ms),
                zoom: (scale?: number, ms?: number) => graph.zoom(scale, ms),
                getGraphBbox: () => graph.box,
                graph2ScreenCoords: (x: number, y: number) => ({ x, y })
            }));
            useEffect(() => {
                graph.mounted = true;
                return () => {
                    graph.mounted = false;
                };
            }, []);
            return createElement('canvas');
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

const mounted = (container = document.createElement('div')) => {
    const renderer = new ForceGraphRenderer();
    act(() => renderer.mount(container));
    return renderer;
};

const at = (x: number, y: number) => {
    for (const [index, candidate] of nodes().entries()) {
        candidate.x = x + index * 100;
        candidate.y = y;
    }
};

afterEach(() => {
    vi.unstubAllGlobals();
    graph.props = undefined;
    graph.zoomToFit = () => undefined;
    graph.centerAt = () => undefined;
    graph.zoom = () => 1;
    graph.box = null;
    vi.useRealTimers();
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

    it('draws an external link as a hollow dot with a border and no tint, named after its URL', () => {
        const renderer = mounted();
        const url = 'https://example.test/docs/page';
        act(() => renderer.render({ kbs: view.kbs, nodes: [view.nodes[0]!, { id: url, kind: 'external', in: 1 }], edges: [] }));
        const { ctx, fills, strokes } = recorder();
        node(url).x = 0;
        node(url).y = 0;

        props().nodeCanvasObject?.(node(url), ctx, 1);

        expect([node(url).label, node(url).kbIndex]).toEqual(['example.test/page', undefined]);
        expect(fills).toEqual([GraphTheme.LIGHT.background]);
        expect(strokes).toEqual([{ style: GraphTheme.LIGHT.muted, dash: [] }]);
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

    it('draws in the colours of the theme it is given', () => {
        const renderer = mounted();
        act(() => renderer.setDark(true));
        expect(props().backgroundColor).toBe(GraphTheme.DARK.background);

        act(() => renderer.setDark(false));
        expect(props().backgroundColor).toBe(GraphTheme.LIGHT.background);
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

    it('keeps a new graph fitted at every step of its layout, without an animation', () => {
        const renderer = mounted();
        const zoomToFit = vi.fn();
        graph.zoomToFit = zoomToFit;
        act(() => renderer.render(view));
        act(() => props().onEngineTick?.());
        act(() => props().onEngineTick?.());
        expect(zoomToFit.mock.calls).toEqual([[0, 44], [0, 44]]);
        act(() => props().onEngineStop?.());
        zoomToFit.mockClear();

        // As after a filter change: some of the nodes are left.
        act(() => renderer.render({ kbs: view.kbs, nodes: [view.nodes[0]], edges: [] }));
        act(() => props().onEngineTick?.());

        expect(zoomToFit.mock.calls).toEqual([[0, 44]]);
    });

    it.each<[string, (renderer: ForceGraphRenderer, canvas: Element) => void]>([
        ['a turn of the wheel', (_, canvas) => canvas.dispatchEvent(new WheelEvent('wheel', { bubbles: true }))],
        ['a press on the canvas', (_, canvas) => canvas.dispatchEvent(new Event('pointerdown', { bubbles: true }))],
        ['Zoom in', renderer => renderer.zoomIn()],
        ['Zoom out', renderer => renderer.zoomOut()]
    ])('leaves the view alone after %s, until the layout ends or a new graph comes', (_, move) => {
        const container = document.createElement('div');
        const renderer = mounted(container);
        const zoomToFit = vi.fn();
        graph.zoomToFit = zoomToFit;
        act(() => renderer.render(view));

        act(() => move(renderer, container.querySelector('canvas')!));
        act(() => props().onEngineTick?.());
        expect(zoomToFit).not.toHaveBeenCalled();
        act(() => props().onEngineStop?.());
        expect(zoomToFit.mock.calls).toEqual([[400, 44]]);

        act(() => renderer.render({ ...view }));
        act(() => props().onEngineTick?.());
        expect(zoomToFit.mock.calls).toEqual([[400, 44], [0, 44]]);
    });

    it('leaves the view alone when a new graph comes in the middle of a pan', () => {
        const container = document.createElement('div');
        const renderer = mounted(container);
        const zoomToFit = vi.fn();
        graph.zoomToFit = zoomToFit;
        const pointerMoves = (buttons: number) => act(() => {
            container.querySelector('canvas')!.dispatchEvent(new MouseEvent('pointermove', { bubbles: true, buttons }));
        });
        act(() => renderer.render(view));

        // The pointer only passes over the canvas.
        pointerMoves(0);
        act(() => props().onEngineTick?.());
        expect(zoomToFit.mock.calls).toEqual([[0, 44]]);

        pointerMoves(1);
        act(() => props().onEngineTick?.());
        expect(zoomToFit.mock.calls).toEqual([[0, 44]]);
    });

    it('does not follow the layout a drag sets off, unless a fit is asked for', () => {
        vi.useFakeTimers();
        const renderer = mounted();
        const zoomToFit = vi.fn();
        act(() => renderer.render(view));
        graph.box = { x: [0, 1], y: [0, 2 * (window.innerHeight - 88)] };
        act(() => props().onEngineStop?.());
        act(() => vi.advanceTimersByTime(400));
        graph.zoomToFit = zoomToFit;

        act(() => props().onEngineTick?.());
        expect(zoomToFit).not.toHaveBeenCalled();
        expect(props().minZoom).toBeCloseTo(0.25);

        act(() => renderer.fit());
        act(() => props().onEngineTick?.());
        expect(zoomToFit.mock.calls).toEqual([[0, 44]]);
        // The dragged node may have widened the graph past the limit.
        expect(props().minZoom).toBe(0.01);
        act(() => props().onEngineStop?.());

        // The next drag is again only a drag.
        act(() => props().onEngineTick?.());
        expect(zoomToFit.mock.calls).toEqual([[0, 44], [400, 44]]);
    });

    it('rings the nodes a search found, dims the others and labels only the found ones at any zoom', () => {
        const renderer = mounted();
        act(() => renderer.render(view));
        act(() => renderer.highlight(new Set(['a'])));
        at(100, 100);
        const found = recorder();
        const other = recorder();
        const labels = recorder();

        props().nodeCanvasObject?.(node('a'), found.ctx, 1);
        props().nodeCanvasObject?.(node('b'), other.ctx, 1);
        props().onRenderFramePost?.(labels.ctx, 1);

        expect(found.strokes).toEqual([{ style: theme.withAlpha(GraphTheme.LIGHT.highlight, 0.95), dash: [] }]);
        expect(found.alpha()).toBe(1);
        expect(other.alpha()).toBe(0.2);
        expect(labels.texts).toEqual(['A']);
    });

    it('centres and zooms on a focused node once the view has settled, in place of the fit', () => {
        const renderer = mounted();
        const zoomToFit = vi.fn();
        const centerAt = vi.fn();
        const zoom = vi.fn();
        Object.assign(graph, { zoomToFit, centerAt, zoom });
        act(() => renderer.render(view));
        at(100, 50);

        act(() => renderer.focus({ nodeId: 'b', request: 1 }));
        props().onEngineTick?.();
        expect(centerAt).not.toHaveBeenCalled();
        props().onEngineStop?.();

        expect(centerAt.mock.calls).toEqual([[200, 50, 400]]);
        expect(zoom.mock.calls).toEqual([[3, 400]]);
        expect(zoomToFit).not.toHaveBeenCalled();
    });

    it('follows the layout while the focused node is not in the graph', () => {
        const renderer = mounted();
        const zoomToFit = vi.fn();
        graph.zoomToFit = zoomToFit;
        act(() => renderer.render(view));

        act(() => renderer.focus({ nodeId: 'elsewhere', request: 1 }));
        act(() => props().onEngineTick?.());

        expect(zoomToFit.mock.calls).toEqual([[0, 44]]);
    });

    it('moves at once to a node focused in a settled view', () => {
        const renderer = mounted();
        const centerAt = vi.fn();
        graph.centerAt = centerAt;
        act(() => renderer.render(view));
        at(100, 50);
        props().onEngineStop?.();

        act(() => renderer.focus({ nodeId: 'a', request: 1 }));
        act(() => renderer.focus({ nodeId: 'a', request: 2 }));

        expect(centerAt.mock.calls).toEqual([[100, 50, 400], [100, 50, 400]]);
    });

    it('fits on request, in a running layout from its next step on, and drops a jump that is still waiting', () => {
        const renderer = mounted();
        const zoomToFit = vi.fn();
        const centerAt = vi.fn();
        Object.assign(graph, { zoomToFit, centerAt });
        act(() => renderer.render(view));
        at(100, 50);
        act(() => renderer.zoomIn());
        act(() => renderer.focus({ nodeId: 'b', request: 1 }));

        act(() => renderer.fit());
        act(() => props().onEngineTick?.());
        expect(zoomToFit.mock.calls).toEqual([[0, 44]]);
        act(() => props().onEngineStop?.());
        act(() => renderer.fit());

        expect(zoomToFit.mock.calls).toEqual([[0, 44], [400, 44], [400, 44]]);
        expect(centerAt).not.toHaveBeenCalled();
    });

    it('zooms one step in or out per press', () => {
        const renderer = mounted();
        const zoom = vi.fn<(scale?: number, ms?: number) => unknown>(scale => scale === undefined ? 3 : undefined);
        graph.zoom = zoom;
        act(() => renderer.render(view));

        act(() => renderer.zoomIn());
        act(() => renderer.zoomIn());
        act(() => renderer.zoomOut());

        expect(zoom.mock.calls.filter(([scale]) => scale !== undefined)).toEqual([[4.5, 400], [4.5, 400], [2, 400]]);
    });

    it('limits zooming out once a fit is done, and lifts the limit for a new graph', () => {
        vi.useFakeTimers();
        const renderer = mounted();
        act(() => renderer.render(view));
        at(0, 0);
        expect(props().minZoom).toBe(0.01);

        // It fits at 0.5.
        graph.box = { x: [0, 1], y: [0, 2 * (window.innerHeight - 88)] };
        act(() => props().onEngineStop?.());
        expect(props().minZoom).toBe(0.01);
        act(() => vi.advanceTimersByTime(400));
        expect(props().minZoom).toBeCloseTo(0.25);

        // A dragged node widens the graph, and the layout settles again: it fits at 0.2.
        graph.box = { x: [0, 5 * (window.innerWidth - 88)], y: [0, 1] };
        act(() => props().onEngineStop?.());
        act(() => vi.advanceTimersByTime(400));
        expect(props().minZoom).toBeCloseTo(0.1);

        act(() => renderer.render({ ...view }));
        expect(props().minZoom).toBe(0.01);
    });

    it('lifts the limit for a fit on request, and works it out again after', () => {
        vi.useFakeTimers();
        const renderer = mounted();
        act(() => renderer.render(view));
        at(0, 0);
        graph.box = { x: [0, 1], y: [0, 2 * (window.innerHeight - 88)] };
        act(() => props().onEngineStop?.());
        act(() => vi.advanceTimersByTime(400));
        expect(props().minZoom).toBeCloseTo(0.25);

        graph.box = { x: [0, 1], y: [0, 5 * (window.innerHeight - 88)] };
        act(() => renderer.fit());
        expect(props().minZoom).toBe(0.01);
        act(() => vi.advanceTimersByTime(400));
        expect(props().minZoom).toBeCloseTo(0.1);
    });

    it('limits zooming out also when a jump to a node took the place of the fit', () => {
        vi.useFakeTimers();
        const renderer = mounted();
        act(() => renderer.render(view));
        at(0, 0);
        graph.box = { x: [0, 1], y: [0, 2 * (window.innerHeight - 88)] };
        act(() => renderer.focus({ nodeId: 'a', request: 1 }));

        act(() => props().onEngineStop?.());
        act(() => vi.advanceTimersByTime(400));

        expect(props().minZoom).toBeCloseTo(0.25);
    });

    it('never puts the limit above the scale the view is at', () => {
        vi.useFakeTimers();
        const renderer = mounted();
        act(() => renderer.render(view));
        at(0, 0);
        graph.box = { x: [0, 1], y: [0, 5 * (window.innerHeight - 88)] };
        act(() => props().onEngineStop?.());
        act(() => vi.advanceTimersByTime(400));

        // Zoomed out to the limit, then an outlying node is dragged in: the graph now fits at 1.
        graph.zoom = () => 0.1;
        graph.box = { x: [0, 1], y: [0, window.innerHeight - 88] };
        act(() => props().onEngineStop?.());
        act(() => vi.advanceTimersByTime(400));

        expect(props().minZoom).toBeCloseTo(0.1);
    });

    it('does nothing before mount and unmounts the graph on destroy', async () => {
        const unmounted = new ForceGraphRenderer();
        expect(() => unmounted.render(view)).not.toThrow();
        expect(() => unmounted.select('a')).not.toThrow();
        expect(() => unmounted.highlight(new Set(['a']))).not.toThrow();
        expect(() => unmounted.focus({ nodeId: 'a', request: 1 })).not.toThrow();
        expect(() => unmounted.fit()).not.toThrow();

        const renderer = mounted();
        expect(graph.mounted).toBe(true);
        renderer.destroy();
        await act(() => Promise.resolve());

        expect(graph.mounted).toBe(false);
        expect(() => renderer.render(view)).not.toThrow();
    });
});
