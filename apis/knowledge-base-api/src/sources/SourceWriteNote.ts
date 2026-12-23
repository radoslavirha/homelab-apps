/** Who a write is for, and why: what a source records with the change, in its own form. */
export interface SourceWriteNote {
    /** What changed: a title or a path. */
    readonly subject: string;
    /** A paragraph of detail. */
    readonly body?: string;
    /** The username of the person the caller writes for. */
    readonly onBehalfOf: string;
    /** The path through which the write arrived. */
    readonly via: string;
    /** Why a document is deleted. */
    readonly reason?: string;
}
