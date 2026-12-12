import type { GraphNode } from '../model/GraphNode.js';

/** A node as the force simulation holds it. The simulation writes the position and velocity. */
export interface ForceNode {
    readonly id: string;
    readonly node: GraphNode;
    readonly label: string;
    /** Place of the node's knowledge base in the sorted list of them: picks its tint. Unset on a hidden node. */
    readonly kbIndex?: number;
    /** Links to and from the node in the drawn view. */
    readonly degree: number;
    x?: number;
    y?: number;
    vx?: number;
    vy?: number;
    fx?: number;
    fy?: number;
}
