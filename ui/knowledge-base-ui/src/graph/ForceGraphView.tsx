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
/** Zoom to fit, as OpenKnowledge does: 400 ms, 44 px padding. */
const FIT_MS = 400;
const FIT_PADDING = 44;
/** The zoom a focused node is shown at: past the one labels start from. */
const FOCUS_ZOOM = 3;
/** A step of the zoom buttons, as in a diagram of the document preview. */
const ZOOM_STEP = 1.5;
/** Links: 1 px, an arrow at the target end, its tip on the node's edge. */
const ARROW_LENGTH = 5;

/**
 * The live force graph: d3 physics, draggable nodes, zoom and pan. A new `data` object is kept
 * zoomed to fit while it is laid out, until the user moves the view, and is fitted once more when
 * the simulation settles; a drag only lets it settle again.
 */
export const ForceGraphView = ({ data, selectedId, matchedIds, focus, viewRequest, dark, width, height, onTap }: Props) => {
    const graph = useRef<ForceGraphMethods<ForceNode, ForceLink>>(undefined);
    const [hoveredId, setHoveredId] = useState<string>();
    /** The simulation runs: for new data, or after a drag. */
    const running = useRef(true);
    /** Its end fits the view. */
    const pendingFit = useRef(true);
    /** Its steps fit the view too. */
    const following = useRef(true);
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

    // No limit until the layout has ended: the graph may fit only at a scale the present one forbids.
    const followLayout = () => {
        pendingFit.current = true;
        following.current = true;
        liftLimit();
    };

    const leaveView = () => {
        following.current = false;
    };

    useEffect(() => {
        running.current = true;
        setHoveredId(undefined);
        followLayout();
    }, [data]);

    useEffect(() => () => window.clearTimeout(limitTimer.current), []);

    const fit = () => {
        liftLimit();
        graph.current?.zoomToFit(FIT_MS, FIT_PADDING);
        limitAfterMove();
    };

    const focusWaits = () => pendingFocus.current !== undefined && data.nodes.some(node => node.id === pendingFocus.current);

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
            leaveView();
            methods.zoom(viewRequest.action === 'in' ? methods.zoom() * ZOOM_STEP : methods.zoom() / ZOOM_STEP, FIT_MS);
            return;
        }
        pendingFocus.current = undefined;
        // The next step of a running layout fits.
        if (running.current) followLayout();
        else fit();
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

    // Not animated: an animation would trail behind the nodes.
    const stepped = () => {
        running.current = true;
        if (following.current && !focusWaits()) graph.current?.zoomToFit(0, FIT_PADDING);
    };

    const settled = () => {
        const fits = pendingFit.current;
        running.current = false;
        pendingFit.current = false;
        following.current = false;
        if (focusWaits()) {
            // The focused node takes the place of the fit.
            applyFocus();
            limitAfterMove();
        } else if (fits) {
            fit();
        } else {
            limitAfterMove();
        }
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
            {/* On the way down: the library lets no wheel event on the canvas come back up. */}
            <div
                onWheelCapture={leaveView}
                onPointerDownCapture={leaveView}
                // A new graph may come in the middle of a pan.
                onPointerMoveCapture={event => event.buttons > 0 && leaveView()}
            >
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
                    onEngineTick={stepped}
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
            </div>
        </>
    );
};
