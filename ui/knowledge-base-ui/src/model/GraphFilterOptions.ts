import type { Facet } from './Facet.js';

/** What the filters offer: the knowledge bases the graph holds and the API's facets. */
export interface GraphFilterOptions {
    /** `kb.yaml` ids of the knowledge bases the caller may read. */
    readonly kbs: readonly string[];
    /** The keys that list their values, so a dropdown can offer them. */
    readonly facets: readonly Facet[];
}
