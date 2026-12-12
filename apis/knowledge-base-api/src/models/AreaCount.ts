import { AdditionalProperties, Description, Example, Required } from '@tsed/schema';

@Description('Documents per area (the computed `area` field — for git, the first folder inside the content root or the mirror root).')
@AdditionalProperties(false)
export class AreaCount {
    @Required()
    @Example('raw')
    public area: string;

    @Required()
    public documents: number;
}
