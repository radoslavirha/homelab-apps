import { AdditionalProperties, Description, Required } from '@tsed/schema';

@Description('Links from one node to another.')
@AdditionalProperties(false)
export class GraphLink {
    @Description('Node id of the document the links are written in.')
    @Required()
    public source: string;

    @Description('Node id of the target.')
    @Required()
    public target: string;

    @Description('How many links the source holds to the target.')
    @Required()
    public count: number;
}
