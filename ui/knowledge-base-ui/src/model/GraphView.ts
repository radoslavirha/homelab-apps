import type { GraphEdge } from './GraphEdge.js';
import type { GraphNode } from './GraphNode.js';

/** The part of the graph that is drawn: the nodes left after filtering and the edges between them. */
export interface GraphView {
    readonly nodes: readonly GraphNode[];
    readonly edges: readonly GraphEdge[];
}
