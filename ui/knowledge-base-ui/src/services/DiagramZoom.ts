/**
 * The zoom steps of a diagram wider than its column. A zoom is a share of the diagram's natural
 * width; none means fitted to the column, which is where zooming out ends.
 */
export class DiagramZoom {
    public static readonly MAX = 2;
    private static readonly STEP = 1.5;

    /** One step closer, from `fit` when fitted, up to twice the natural width. */
    public closer(zoom: number | undefined, fit: number): number {
        return Math.min(DiagramZoom.MAX, (zoom ?? fit) * DiagramZoom.STEP);
    }

    /** One step back; none once that is no wider than fitted. */
    public further(zoom: number, fit: number): number | undefined {
        const next = zoom / DiagramZoom.STEP;
        // Rounded, so that the steps that led in lead all the way out.
        return next > fit * 1.001 ? next : undefined;
    }
}
