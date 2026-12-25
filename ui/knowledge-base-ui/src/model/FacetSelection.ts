import type { FacetSource } from './FacetSource.js';

/** The values the user picked for one facet key. The API matches any of them. */
export interface FacetSelection {
    readonly source: FacetSource;
    readonly key: string;
    readonly values: readonly string[];
}
