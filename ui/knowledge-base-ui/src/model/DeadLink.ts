import type { GraphNode } from './GraphNode.js';
import type { MissingReason } from './MissingReason.js';

/** A link of a document whose target is not there. */
export interface DeadLink {
    /** The document the link is written in. */
    readonly source: GraphNode;
    /** The `missing` node it points at. */
    readonly target: GraphNode;
    /** Unset when the API gave the target none. */
    readonly reason?: MissingReason;
}
