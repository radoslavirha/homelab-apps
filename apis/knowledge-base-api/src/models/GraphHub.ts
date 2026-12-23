import { AdditionalProperties, Description, Required } from '@tsed/schema';

@Description('A document many others link to.')
@AdditionalProperties(false)
export class GraphHub {
    @Required()
    public id: string;

    @Description('Distinct nodes linking to it.')
    @Required()
    public in: number;
}
