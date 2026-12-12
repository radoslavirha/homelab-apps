import type { GraphPalette } from './GraphPalette.js';

/** What a frame is drawn with besides the graph itself. */
export interface PaintState {
    readonly palette: GraphPalette;
    readonly selectedId?: string;
    /** The nodes a search found: ringed and labelled, the rest dimmed. Unset without a search. */
    readonly matchedIds?: ReadonlySet<string>;
    /** The hovered node and its neighbours; everything else is dimmed. Unset when nothing is hovered. */
    readonly highlight?: ReadonlySet<string>;
    readonly hoveredId?: string;
}
