import { AdditionalProperties, Description, Example, Required } from '@tsed/schema';

@Description('Which document.')
@AdditionalProperties(false)
export class DocumentReference {
    @Description('Link id (`kb.yaml`) of the document\'s knowledge base.')
    @Required()
    @Example('business')
    public kb: string;

    @Description('Id (path) of the document.')
    @Required()
    @Example('content/rules/order-limit.md')
    public id: string;
}
