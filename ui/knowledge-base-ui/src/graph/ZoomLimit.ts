interface Box {
    x: [number, number];
    y: [number, number];
}

/**
 * How far out the graph can be zoomed: to half the scale it fits at, so it never shrinks to a speck.
 * A fixed limit cannot do that, because a large graph fits only at a scale where a small one is lost.
 */
export class ZoomLimit {
    /** The library's own minimum: no limit of ours. */
    public static readonly NONE = 0.01;
    private static readonly SHARE = 0.5;
    /** The limit of a graph of a few nodes, which fits far closer than its dots need to be seen. */
    private static readonly MAX = 1;

    /** `box` is what is drawn, in graph units; it is missing when nothing is. */
    public of(box: Box | null | undefined, width: number, height: number, padding: number): number {
        if (box === null || box === undefined) return ZoomLimit.NONE;
        const fitted = Math.min(
            (width - 2 * padding) / (box.x[1] - box.x[0]),
            (height - 2 * padding) / (box.y[1] - box.y[0])
        );
        return Math.max(ZoomLimit.NONE, Math.min(ZoomLimit.MAX, fitted * ZoomLimit.SHARE));
    }
}
