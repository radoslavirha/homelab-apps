import type { GraphEdge } from './GraphEdge.js';
import type { GraphNode } from './GraphNode.js';

/** The part of the graph that is drawn: the nodes left after filtering and the edges between them. */
export interface GraphView {
    /** `kb.yaml` ids of every knowledge base the caller may read, sorted; the same under any filter. */
    readonly kbs: readonly string[];
    readonly nodes: readonly GraphNode[];
    readonly edges: readonly GraphEdge[];
}
