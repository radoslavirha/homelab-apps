import type { GraphEdge } from './GraphEdge.js';
import type { GraphNode } from './GraphNode.js';
import type { KnowledgeBase } from './KnowledgeBase.js';

/** What the UI draws: the graph and the knowledge bases it spans, independent of the wire format. */
export interface GraphModel {
    readonly knowledgeBases: readonly KnowledgeBase[];
    readonly nodes: readonly GraphNode[];
    readonly edges: readonly GraphEdge[];
}
