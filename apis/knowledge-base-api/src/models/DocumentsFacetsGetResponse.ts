import { AdditionalProperties, CollectionOf, Description, Required } from '@tsed/schema';
import { Facet } from './Facet.js';

@Description('The keys of the documents\' `metadata` and `computed` fields and the values they take.')
@AdditionalProperties(false)
export class DocumentsFacetsGetResponse {
    @Description('Ordered by source (`metadata`, then `computed`) and key.')
    @Required()
    @CollectionOf(Facet)
    public facets: Facet[];
}
