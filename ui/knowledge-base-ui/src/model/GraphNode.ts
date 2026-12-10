import type { GraphNodeKind } from './GraphNodeKind.js';
import type { MissingReason } from './MissingReason.js';

/** One node of the link graph. Everything past `kb` is unset where the node's kind has none. */
export interface GraphNode {
    readonly id: string;
    readonly kind: GraphNodeKind;
    /** `kb.yaml` id of the knowledge base. */
    readonly kb: string;
    /** The document's id in its knowledge base. Not on a hidden node. */
    readonly docId?: string;
    /** The document's file path in its repository. Only on a `doc` node. */
    readonly path?: string;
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
