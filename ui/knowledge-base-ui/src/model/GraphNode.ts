import type { GraphNodeKind } from './GraphNodeKind.js';
import type { MissingReason } from './MissingReason.js';

/** One node of the link graph. Everything past `kind` is unset where the node's kind has none. */
export interface GraphNode {
    readonly id: string;
    readonly kind: GraphNodeKind;
    /** `kb.yaml` id of the knowledge base. Not on an external node, whose `id` is the URL as written. */
    readonly kb?: string;
    /** The document's id in its knowledge base; for a `GIT` source, its file path in the repository. Not on a hidden or external node. */
    readonly docId?: string;
    readonly title?: string;
    readonly type?: string;
    readonly area?: string;
    /** Distinct nodes linking to it. */
    readonly in?: number;
    /** Distinct nodes it links to. */
    readonly out?: number;
    /** Links in it to an external URL. */
    readonly external?: number;
    readonly reason?: MissingReason;
    /** Frontmatter, when asked for. */
    readonly metadata?: Readonly<Record<string, unknown>>;
    /** What the source derived from where the document lives, when asked for. */
    readonly computed?: Readonly<Record<string, unknown>>;
}
