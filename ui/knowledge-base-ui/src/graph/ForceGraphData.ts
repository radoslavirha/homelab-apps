import type { ForceLink } from './ForceLink.js';
import type { ForceNode } from './ForceNode.js';

/** What the force graph draws. A new object means a new view, which is zoomed to fit once it settles. */
export interface ForceGraphData {
    readonly nodes: ForceNode[];
    readonly links: ForceLink[];
}
