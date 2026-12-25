import { AdditionalProperties, CollectionOf, Description, Enum, Example, Nullable, Required } from '@tsed/schema';
import { FacetValue } from './FacetValue.js';

@Description('One key of the documents\' `metadata` or `computed` fields, with the values it takes.')
@AdditionalProperties(false)
export class Facet {
    @Description('Where the key is: `metadata` (what the document says about itself) or `computed` (what the source derived).')
    @Required()
    @Enum('metadata', 'computed')
    public source: string;

    @Description('The key name.')
    @Required()
    @Example('type')
    public key: string;

    @Description('How many distinct scalar values the key has. Objects, arrays and null are not counted.')
    @Required()
    public distinct: number;

    @Description('Every value, most documents first. Null when `distinct` is above `facets.maxDistinctValues`.')
    @Required()
    @Nullable(Array)
    @CollectionOf(FacetValue)
    public values: FacetValue[] | null;
}
