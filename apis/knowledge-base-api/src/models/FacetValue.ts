import { AdditionalProperties, Description, Required } from '@tsed/schema';

@Description('One value of a facet and how many documents have it.')
@AdditionalProperties(false)
export class FacetValue {
    @Description('The value as text.')
    @Required()
    public value: string;

    @Description('Number of documents holding the value.')
    @Required()
    public documents: number;
}
