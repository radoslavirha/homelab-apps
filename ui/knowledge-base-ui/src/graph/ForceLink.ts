import type { ForceNode } from './ForceNode.js';

/** A link as the force simulation holds it. The simulation swaps the ids for the node objects. */
export interface ForceLink {
    source: string | ForceNode;
    target: string | ForceNode;
    readonly count: number;
}
