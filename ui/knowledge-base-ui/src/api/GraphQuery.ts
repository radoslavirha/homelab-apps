/** The query of `GET /documents/graph`. Everything is optional. */
export interface GraphQuery {
    /** Knowledge base config ids. Default: every one the caller may read. */
    readonly kb?: readonly string[];
    readonly include?: readonly ('metadata' | 'snippet' | 'external')[];
    /** A node id: only the documents within `depth` links of it. */
    readonly around?: string;
    readonly depth?: number;
}
