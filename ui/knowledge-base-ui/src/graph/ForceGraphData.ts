import type { ForceLink } from './ForceLink.js';
import type { ForceNode } from './ForceNode.js';

/** What the force graph draws. A new object means a new view, which is laid out and zoomed to fit. */
export interface ForceGraphData {
    /** `kb.yaml` ids of the legend, in tint order. */
    readonly kbs: readonly string[];
    readonly nodes: ForceNode[];
    readonly links: ForceLink[];
}
