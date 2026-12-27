import { AdditionalProperties, Description, Property, Required } from '@tsed/schema';

@AdditionalProperties(false)
@Description('Which document.')
export class DocumentReference {
    @Description('Link id of the knowledge base the document is in, as its `conventions` show it.')
    @Required()
    @Property()
    public kb: string;

    @Description('Id (path) of the document.')
    @Required()
    @Property()
    public id: string;
}
