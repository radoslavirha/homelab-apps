import type { FacetSource } from './FacetSource.js';

/** One key of the documents' `metadata` or `computed` fields. */
export interface Facet {
    readonly source: FacetSource;
    readonly key: string;
    /** How many distinct values the key has. */
    readonly distinct: number;
    /** Every value, most documents first. Unset when the key has too many to list. */
    readonly values?: readonly string[];
}
