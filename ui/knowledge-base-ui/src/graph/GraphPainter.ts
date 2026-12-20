import type { ForceLink } from './ForceLink.js';
import type { ForceNode } from './ForceNode.js';
import { NodeFields } from '../services/NodeFields.js';
import { GraphTheme } from './GraphTheme.js';
import { LabelPlacer } from './LabelPlacer.js';
import type { PaintState } from './PaintState.js';

const nodeFields = new NodeFields();

/**
 * Draws nodes, links and labels on the force graph's canvas. Plain dots: radius 5, 7 when selected
 * with a ring, a dashed ring on a missing node, and a hollow dot with a border for an external link. Sizes, ring alphas and the label zoom threshold
 * follow OpenKnowledge's graph; the hover dimming is this UI's own.
 */
export class GraphPainter {
    public static readonly RADIUS = 5;
    public static readonly SELECTED_RADIUS = 7;
    /** Labels show from this zoom on. */
    public static readonly LABEL_ZOOM = 1.8;
    private static readonly DIMMED_ALPHA = 0.2;
    /** Border of a hollow dot, in graph units, so that it stays hollow at every zoom. */
    private static readonly BORDER = 1.5;

    private readonly theme = new GraphTheme();
    private readonly placer = new LabelPlacer();

    public nodeColour(node: ForceNode, state: PaintState): string {
        if (node.id === state.selectedId) return state.palette.highlight;
        if (node.node.kind === 'missing') return state.palette.missing;
        if (state.highlight?.has(node.id)) return state.palette.highlight;
        if (node.kbIndex === undefined) return state.palette.muted;
        return this.theme.tint(state.palette, node.kbIndex);
    }

    /** Radius of the dot, in graph units. */
    public radius(node: ForceNode, state: PaintState): number {
        return node.id === state.selectedId ? GraphPainter.SELECTED_RADIUS : GraphPainter.RADIUS;
    }

    /** Radius of the ring, or of the dot where there is none: also the region a click hits. */
    public outerRadius(node: ForceNode, state: PaintState, scale: number): number {
        const radius = this.radius(node, state);
        const ring = 2 / Math.max(scale, 0.01);
        if (node.id === state.selectedId) return radius + ring;
        if (node.node.kind === 'missing') return GraphPainter.RADIUS + ring;
        if (state.matchedIds?.has(node.id)) return radius + ring;
        return radius;
    }

    public paintNode(node: ForceNode, ctx: CanvasRenderingContext2D, scale: number, state: PaintState): void {
        if (node.x === undefined || node.y === undefined) return;
        const radius = this.radius(node, state);
        const outer = this.outerRadius(node, state, scale);
        const dark = state.palette.dark;
        ctx.save();
        if (this.dimmed(node, state)) ctx.globalAlpha = GraphPainter.DIMMED_ALPHA;
        const hollow = node.node.kind === 'external';
        ctx.beginPath();
        // The border is inside the radius, where the arrows stop.
        ctx.arc(node.x, node.y, hollow ? radius - GraphPainter.BORDER / 2 : radius, 0, 2 * Math.PI, false);
        ctx.fillStyle = hollow ? state.palette.background : this.nodeColour(node, state);
        ctx.fill();
        if (hollow) {
            ctx.strokeStyle = this.nodeColour(node, state);
            ctx.lineWidth = GraphPainter.BORDER;
            ctx.stroke();
        }
        if (outer > radius) {
            const missing = node.node.kind === 'missing' && node.id !== state.selectedId;
            ctx.beginPath();
            ctx.arc(node.x, node.y, outer, 0, 2 * Math.PI, false);
            ctx.strokeStyle = missing
                ? this.theme.withAlpha(state.palette.missing, dark ? 0.58 : 0.38)
                : this.theme.withAlpha(state.palette.highlight, state.matchedIds?.has(node.id) ? 0.95 : dark ? 0.5 : 0.3);
            ctx.lineWidth = (missing ? 1.75 : 2) / scale;
            ctx.setLineDash(missing ? [3 / scale, 2 / scale] : []);
            ctx.stroke();
            ctx.setLineDash([]);
        }
        ctx.restore();
    }

    public paintPointerArea(node: ForceNode, colour: string, ctx: CanvasRenderingContext2D, scale: number, state: PaintState): void {
        if (node.x === undefined || node.y === undefined) return;
        ctx.beginPath();
        ctx.arc(node.x, node.y, this.outerRadius(node, state, scale), 0, 2 * Math.PI, false);
        ctx.fillStyle = colour;
        ctx.fill();
    }

    public linkColour(link: ForceLink, state: PaintState): string {
        const muted = this.theme.withAlpha(state.palette.muted, state.palette.dark ? 0.28 : 0.33);
        if (state.hoveredId === undefined) return muted;
        return this.touchesHovered(link, state)
            ? this.theme.withAlpha(state.palette.highlight, 0.9)
            : this.theme.withAlpha(state.palette.muted, 0.08);
    }

    /** The arrow head, stronger than its line at rest, so the direction reads. */
    public arrowColour(link: ForceLink, state: PaintState): string {
        if (state.hoveredId !== undefined) return this.linkColour(link, state);
        return this.theme.withAlpha(state.palette.muted, 0.75);
    }

    /**
     * Labels as chips in screen pixels, over the drawn frame. Only from `LABEL_ZOOM` on, and only
     * as many as `LabelPlacer` lets fit. While a search marks nodes, those are labelled at any zoom
     * and no others, unless one is hovered.
     */
    public paintLabels(
        ctx: CanvasRenderingContext2D,
        nodes: readonly ForceNode[],
        scale: number,
        viewport: { width: number; height: number },
        toScreen: (x: number, y: number) => { x: number; y: number },
        state: PaintState
    ): void {
        const searched = state.highlight === undefined ? state.matchedIds : undefined;
        if (searched === undefined && scale < GraphPainter.LABEL_ZOOM) return;
        ctx.save();
        const ratio = window.devicePixelRatio || 1;
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.font = `${LabelPlacer.FONT_PX}px system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        const candidates = nodes.flatMap(node => {
            if (node.x === undefined || node.y === undefined) return [];
            if (this.dimmed(node, state)) return [];
            const screen = toScreen(node.x, node.y);
            return [{ id: node.id, text: node.label, x: screen.x, y: screen.y, radius: this.outerRadius(node, state, scale) * scale + 4, degree: node.degree }];
        });
        const placements = this.placer.place(candidates, viewport, text => ctx.measureText(text).width);
        const dark = state.palette.dark;
        for (const placement of placements) {
            ctx.fillStyle = this.theme.withAlpha(state.palette.background, dark ? 0.92 : 0.94);
            ctx.fillRect(placement.left, placement.top, placement.width, placement.height);
            ctx.strokeStyle = this.theme.withAlpha(state.palette.foreground, 0.08);
            ctx.lineWidth = 1;
            ctx.strokeRect(placement.left, placement.top, placement.width, placement.height);
            ctx.fillStyle = state.palette.foreground;
            ctx.fillText(placement.text, placement.textX, placement.textY);
        }
        ctx.restore();
    }

    /** The hover tooltip, as HTML: the label, and what the node is when it is not a plain document. */
    public tooltip(node: ForceNode): string {
        const lines = [`<strong>${this.escape(node.label)}</strong>`];
        if (node.node.kind === 'missing') lines.push('Missing: the link target does not exist');
        if (node.node.kind === 'hidden') lines.push('A knowledge base you may not read');
        if (node.node.kind === 'external') lines.push(`External link: ${this.escape(node.id)}`);
        for (const field of nodeFields.entries(node.node)) lines.push(`${this.escape(field.name)}: ${this.escape(field.value)}`);
        return lines.join('<br>');
    }

    /** A link end is an id until the simulation has swapped in the node. */
    public endId(end: string | ForceNode): string {
        return typeof end === 'string' ? end : end.id;
    }

    /** Hover decides first; without it, a search. The selected node is never dimmed by a search. */
    private dimmed(node: ForceNode, state: PaintState): boolean {
        if (state.highlight !== undefined) return !state.highlight.has(node.id);
        return state.matchedIds !== undefined && !state.matchedIds.has(node.id) && node.id !== state.selectedId;
    }

    private touchesHovered(link: ForceLink, state: PaintState): boolean {
        return this.endId(link.source) === state.hoveredId || this.endId(link.target) === state.hoveredId;
    }

    private escape(text: string): string {
        return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
}
