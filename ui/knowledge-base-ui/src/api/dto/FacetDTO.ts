import type { FacetSource } from '../../model/FacetSource.js';
import type { FacetValueDTO } from './FacetValueDTO.js';

/** One key of the documents' `metadata` or `computed` fields. */
export interface FacetDTO {
    source: FacetSource;
    key: string;
    distinct: number;
    /** Null when the key has more distinct values than the API lists. */
    values: FacetValueDTO[] | null;
}
