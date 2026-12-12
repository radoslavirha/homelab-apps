/** What the user filters the graph by. An unset field does not filter. */
export interface GraphFilterValue {
    /** `kb.yaml` id of the knowledge base. */
    readonly kb?: string;
    readonly area?: string;
    readonly type?: string;
    /** Draw the nodes of knowledge bases the caller may not read. */
    readonly showHidden: boolean;
    /** Draw the URLs that drawn documents link to. */
    readonly showExternal: boolean;
}
