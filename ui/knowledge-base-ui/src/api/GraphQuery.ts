/** The query of `GET /documents/graph`. Everything is optional. */
export interface GraphQuery {
    /** Knowledge base config ids. Default: every one the caller may read. */
    readonly kb?: readonly string[];
    readonly include?: readonly ('metadata' | 'computed' | 'external')[];
    /** A node id: only the documents within `depth` links of it. */
    readonly around?: string;
    readonly depth?: number;
    /** `<source>.<key>:<value>`, each as the API reads it; see `GraphFilter.filterParams`. */
    readonly filter?: readonly string[];
}
