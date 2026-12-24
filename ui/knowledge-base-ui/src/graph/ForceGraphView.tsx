import { useEffect, useMemo, useRef, useState } from 'react';
import ForceGraph2D from 'react-force-graph-2d';
import type { ForceGraphMethods } from 'react-force-graph-2d';
import type { FocusRequest } from '../model/FocusRequest.js';
import type { ViewRequest } from '../model/ViewRequest.js';
import type { ForceGraphData } from './ForceGraphData.js';
import type { ForceLink } from './ForceLink.js';
import type { ForceNode } from './ForceNode.js';
import type { PaintState } from './PaintState.js';
import { GraphPainter } from './GraphPainter.js';
import { GraphTheme } from './GraphTheme.js';
import { ZoomLimit } from './ZoomLimit.js';

interface Props {
    data: ForceGraphData;
    selectedId?: string;
    /** The nodes a search found. */
    matchedIds?: ReadonlySet<string>;
    focus?: FocusRequest;
    viewRequest?: ViewRequest;
    dark: boolean;
    /** Unset until the container has a size; the graph then takes the window's. */
    width?: number;
    height?: number;
    onTap: (nodeId: string | undefined) => void;
}

const painter = new GraphPainter();
const theme = new GraphTheme();
const zoomLimit = new ZoomLimit();

/** Physics as in OpenKnowledge's graph: d3's default decays, stopped after 150 ticks. */
const ALPHA_DECAY = 0.0228;
const VELOCITY_DECAY = 0.4;
const COOLDOWN_TICKS = 150;
/** Zoom to fit, as OpenKnowledge does: 400 ms, 44 px padding, at most once per 650 ms. */
const FIT_MS = 400;
const FIT_PADDING = 44;
const FIT_THROTTLE_MS = 650;
/** The zoom a focused node is shown at: past the one labels start from. */
const FOCUS_ZOOM = 3;
/** A step of the zoom buttons, as in a diagram of the document preview. */
const ZOOM_STEP = 1.5;
/** Links: 1 px, an arrow at the target end, its tip on the node's edge. */
const ARROW_LENGTH = 5;

/**
 * The live force graph: d3 physics, draggable nodes, zoom and pan. A new `data` object is
 * zoomed to fit once the simulation settles; a drag only lets it settle again.
 */
export const ForceGraphView = ({ data, selectedId, matchedIds, focus, viewRequest, dark, width, height, onTap }: Props) => {
    const graph = useRef<ForceGraphMethods<ForceNode, ForceLink>>(undefined);
    const [hoveredId, setHoveredId] = useState<string>();
    const pendingFit = useRef(true);
    const lastFit = useRef(0);
    const pendingFocus = useRef<string>(undefined);
    const [minZoom, setMinZoom] = useState(ZoomLimit.NONE);
    const limitTimer = useRef<number>(undefined);

    const liftLimit = () => {
        window.clearTimeout(limitTimer.current);
        setMinZoom(ZoomLimit.NONE);
    };

    // Set once the view has moved, and never above the scale it is at: the next zoom would jump to it.
    const limitAfterMove = () => {
        window.clearTimeout(limitTimer.current);
        limitTimer.current = window.setTimeout(() => {
            const methods = graph.current;
            if (methods === undefined) return;
            const limit = zoomLimit.of(methods.getGraphBbox(), width ?? window.innerWidth, height ?? window.innerHeight, FIT_PADDING);
            setMinZoom(Math.min(limit, methods.zoom()));
        }, FIT_MS);
    };

    useEffect(() => {
        pendingFit.current = true;
        setHoveredId(undefined);
        // The new graph may fit only at a scale the last one's limit forbids.
        liftLimit();
    }, [data]);

    useEffect(() => () => window.clearTimeout(limitTimer.current), []);

    const fit = () => {
        liftLimit();
        graph.current?.zoomToFit(FIT_MS, FIT_PADDING);
        limitAfterMove();
    };

    const applyFocus = () => {
        const target = data.nodes.find(node => node.id === pendingFocus.current);
        if (target?.x === undefined || target.y === undefined || graph.current === undefined) return;
        pendingFocus.current = undefined;
        graph.current.centerAt(target.x, target.y, FIT_MS);
        graph.current.zoom(FOCUS_ZOOM, FIT_MS);
    };

    // A layout still running, or a node not drawn yet, is waited for: `onEngineStop` does it then.
    useEffect(() => {
        if (focus === undefined) return;
        pendingFocus.current = focus.nodeId;
        if (!pendingFit.current) applyFocus();
        // Only a new request moves the view, not a new graph.
    }, [focus]);

    useEffect(() => {
        const methods = graph.current;
        if (viewRequest === undefined || methods === undefined) return;
        if (viewRequest.action !== 'fit') {
            methods.zoom(viewRequest.action === 'in' ? methods.zoom() * ZOOM_STEP : methods.zoom() / ZOOM_STEP, FIT_MS);
            return;
        }
        pendingFocus.current = undefined;
        // A node without a position has no place in the fit yet; the layout ends with one.
        if (data.nodes.every(node => node.x !== undefined && node.y !== undefined)) fit();
        // Only a press moves the view, not a new graph.
    }, [viewRequest]);

    const highlight = useMemo(() => {
        if (hoveredId === undefined) return undefined;
        const ids = new Set([hoveredId]);
        for (const link of data.links) {
            const source = painter.endId(link.source);
            const target = painter.endId(link.target);
            if (source === hoveredId) ids.add(target);
            if (target === hoveredId) ids.add(source);
        }
        return ids;
    }, [data, hoveredId]);

    const palette = theme.palette(dark);
    const state: PaintState = { palette, selectedId, matchedIds, highlight, hoveredId };

    const settled = () => {
        if (data.nodes.some(node => node.id === pendingFocus.current)) {
            // The focused node takes the place of the fit.
            pendingFit.current = false;
            applyFocus();
            limitAfterMove();
            return;
        }
        const now = Date.now();
        if (!pendingFit.current || now - lastFit.current < FIT_THROTTLE_MS) {
            limitAfterMove();
            return;
        }
        pendingFit.current = false;
        lastFit.current = now;
        fit();
    };

    return (
        <>
            <ul className="graph-legend" aria-label="Knowledge bases">
                {data.kbs.map((kb, index) => (
                    <li key={kb}>
                        <span className="graph-legend__swatch" style={{ background: theme.tint(palette, index) }} />
                        {kb}
                    </li>
                ))}
            </ul>
            <ForceGraph2D<ForceNode, ForceLink>
                ref={graph}
                graphData={data}
                width={width}
                height={height}
                minZoom={minZoom}
                backgroundColor={palette.background}
                nodeId="id"
                // The arrows stop at the radius these two give, so it has to be the one the node is drawn with.
                nodeRelSize={GraphPainter.RADIUS}
                nodeVal={node => (painter.radius(node, state) / GraphPainter.RADIUS) ** 2}
                nodeLabel={node => painter.tooltip(node)}
                cooldownTicks={COOLDOWN_TICKS}
                d3AlphaDecay={ALPHA_DECAY}
                d3VelocityDecay={VELOCITY_DECAY}
                onEngineStop={settled}
                nodeCanvasObjectMode={() => 'replace'}
                nodeCanvasObject={(node, ctx, scale) => painter.paintNode(node, ctx, scale, state)}
                nodePointerAreaPaint={(node, colour, ctx, scale) => painter.paintPointerArea(node, colour, ctx, scale, state)}
                onRenderFramePost={(ctx, scale) => {
                    const methods = graph.current;
                    if (methods === undefined) return;
                    const canvas = ctx.canvas as HTMLCanvasElement | undefined;
                    const ratio = window.devicePixelRatio || 1;
                    const viewport = { width: width ?? (canvas?.width ?? 0) / ratio, height: height ?? (canvas?.height ?? 0) / ratio };
                    painter.paintLabels(ctx, data.nodes, scale, viewport, (x, y) => methods.graph2ScreenCoords(x, y), state);
                }}
                linkColor={link => painter.linkColour(link, state)}
                linkWidth={1}
                linkDirectionalArrowLength={ARROW_LENGTH}
                linkDirectionalArrowRelPos={1}
                linkDirectionalArrowColor={link => painter.arrowColour(link, state)}
                onNodeHover={node => setHoveredId(node?.id)}
                onNodeClick={node => onTap(node.id)}
                onLinkClick={() => onTap(undefined)}
                onBackgroundClick={() => onTap(undefined)}
            />
        </>
    );
};
