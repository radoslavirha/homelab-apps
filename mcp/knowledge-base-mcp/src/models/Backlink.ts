import { Description, Nullable, Property, Required } from '@tsed/schema';

@Description('One link pointing at the document.')
export class Backlink {
    @Description('Link id of the knowledge base the linking document is in, as its `conventions` show it.')
    @Required()
    @Property()
    public kb: string;

    @Description('Id (path) of the linking document.')
    @Required()
    @Property()
    public id: string;

    @Description('The heading of this document the link names, when it names one.')
    @Nullable(String)
    public anchor: string | null;

    @Description('Where the link is written: `body` or `frontmatter:<key>`.')
    @Required()
    @Property()
    public origin: string;
}
