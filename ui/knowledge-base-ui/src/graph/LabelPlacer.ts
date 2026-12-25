/** A node that may get a label, in screen pixels. */
export interface LabelCandidate {
    readonly id: string;
    readonly text: string;
    readonly x: number;
    readonly y: number;
    readonly radius: number;
    readonly degree: number;
}

/** A label chip that fits: its rectangle and where its text starts (centre, top). */
export interface LabelPlacement {
    readonly id: string;
    readonly text: string;
    readonly left: number;
    readonly top: number;
    readonly width: number;
    readonly height: number;
    readonly textX: number;
    readonly textY: number;
}

interface Rect {
    readonly left: number;
    readonly top: number;
    readonly right: number;
    readonly bottom: number;
}

type Side = 'bottom' | 'top' | 'right' | 'left';

/**
 * Picks which nodes get a label, so labels thin out as the view gets crowded: nodes nearest the
 * centre first, then the most linked. A label goes below its node, else above, right or left,
 * and only where it overlaps no other label or node and stays inside the view.
 * Numbers follow OpenKnowledge's graph: 18 labels, 150 px wide, 10 px text in an 18 px chip.
 */
export class LabelPlacer {
    public static readonly MAX_LABELS = 18;
    public static readonly MAX_WIDTH_PX = 150;
    public static readonly FONT_PX = 10;
    private static readonly PADDING_X = 6;
    private static readonly PADDING_Y = 4;
    private static readonly GAP = 4;
    private static readonly MARGIN = 8;
    private static readonly NODE_CLEARANCE = 2;
    private static readonly SIDES: readonly Side[] = ['bottom', 'top', 'right', 'left'];

    public place(
        candidates: readonly LabelCandidate[],
        viewport: { width: number; height: number },
        measure: (text: string) => number
    ): LabelPlacement[] {
        if (viewport.width <= 0 || viewport.height <= 0) return [];
        const centreX = viewport.width / 2;
        const centreY = viewport.height / 2;
        const ordered = candidates
            .map(candidate => ({ candidate, distance: Math.hypot(candidate.x - centreX, candidate.y - centreY) }))
            .sort((a, b) => a.distance - b.distance
                || b.candidate.degree - a.candidate.degree
                || a.candidate.text.length - b.candidate.text.length
                || a.candidate.id.localeCompare(b.candidate.id));

        const placed: LabelPlacement[] = [];
        for (const { candidate } of ordered) {
            if (placed.length >= LabelPlacer.MAX_LABELS) break;
            const text = this.fit(candidate.text, measure);
            if (text === '') continue;
            const placement = this.firstFree(candidate, text, measure(text), viewport, placed, candidates);
            if (placement !== undefined) placed.push(placement);
        }
        return placed;
    }

    /** The text, or its longest start that fits with `…` after it; empty when not even that fits. */
    public fit(text: string, measure: (text: string) => number): string {
        if (measure(text) <= LabelPlacer.MAX_WIDTH_PX) return text;
        for (let end = text.length - 1; end >= 1; end--) {
            const cut = `${text.slice(0, end).trimEnd()}…`;
            if (measure(cut) <= LabelPlacer.MAX_WIDTH_PX) return cut;
        }
        return '';
    }

    private firstFree(
        candidate: LabelCandidate,
        text: string,
        textWidth: number,
        viewport: { width: number; height: number },
        placed: readonly LabelPlacement[],
        nodes: readonly LabelCandidate[]
    ): LabelPlacement | undefined {
        for (const side of LabelPlacer.SIDES) {
            const placement = this.at(candidate, text, textWidth, side);
            const rect = this.rect(placement);
            if (!this.inside(rect, viewport)) continue;
            if (placed.some(other => this.overlaps(rect, this.rect(other)))) continue;
            if (nodes.some(node => node.id !== candidate.id && this.covers(rect, node))) continue;
            return placement;
        }
        return undefined;
    }

    private at(candidate: LabelCandidate, text: string, textWidth: number, side: Side): LabelPlacement {
        const width = textWidth + LabelPlacer.PADDING_X * 2;
        const height = LabelPlacer.FONT_PX + LabelPlacer.PADDING_Y * 2;
        let left = candidate.x - width / 2;
        let top = candidate.y + candidate.radius + LabelPlacer.GAP;
        if (side === 'top') top = candidate.y - candidate.radius - LabelPlacer.GAP - height;
        if (side === 'right' || side === 'left') top = candidate.y - height / 2;
        if (side === 'right') left = candidate.x + candidate.radius + LabelPlacer.GAP;
        if (side === 'left') left = candidate.x - candidate.radius - LabelPlacer.GAP - width;
        return { id: candidate.id, text, left, top, width, height, textX: left + width / 2, textY: top + LabelPlacer.PADDING_Y };
    }

    private rect(placement: LabelPlacement): Rect {
        return { left: placement.left, top: placement.top, right: placement.left + placement.width, bottom: placement.top + placement.height };
    }

    private inside(rect: Rect, viewport: { width: number; height: number }): boolean {
        return rect.left >= LabelPlacer.MARGIN && rect.top >= LabelPlacer.MARGIN
            && rect.right <= viewport.width - LabelPlacer.MARGIN && rect.bottom <= viewport.height - LabelPlacer.MARGIN;
    }

    private overlaps(a: Rect, b: Rect): boolean {
        return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    }

    private covers(rect: Rect, node: LabelCandidate): boolean {
        const nearestX = Math.min(rect.right, Math.max(rect.left, node.x));
        const nearestY = Math.min(rect.bottom, Math.max(rect.top, node.y));
        return Math.hypot(node.x - nearestX, node.y - nearestY) < node.radius + LabelPlacer.NODE_CLEARANCE;
    }
}
