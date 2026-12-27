import { Description, Property, Required } from '@tsed/schema';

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
