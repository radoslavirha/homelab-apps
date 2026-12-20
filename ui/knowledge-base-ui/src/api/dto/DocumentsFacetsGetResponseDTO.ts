import type { FacetDTO } from './FacetDTO.js';

/** `GET /documents/facets` */
export interface DocumentsFacetsGetResponseDTO {
    facets: FacetDTO[];
}
