/** The values the filters offer, taken from the graph itself. */
export interface GraphFilterOptions {
    /** `kb.yaml` ids of the knowledge bases the caller may read. */
    readonly kbs: readonly string[];
    readonly areas: readonly string[];
    readonly types: readonly string[];
}
