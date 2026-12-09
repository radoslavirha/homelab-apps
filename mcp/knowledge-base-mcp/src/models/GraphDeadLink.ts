import { Description, Property, Required } from '@tsed/schema';

@Description('One link whose target is not indexed.')
export class GraphDeadLink {
    @Description('Id (path) of the document the link is written in.')
    @Required()
    @Property()
    public source: string;

    @Description('The missing target as `kb:<link id>/<document id>`, naming its knowledge base.')
    @Required()
    @Property()
    public target: string;

    @Description('Why the target is not there: `missing`, `unknown-kb` or `outside-mirror`.')
    @Required()
    @Property()
    public reason: string;
}
