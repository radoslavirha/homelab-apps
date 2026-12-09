import { AdditionalProperties, Description, Example, Nullable, Required } from '@tsed/schema';

@Description('One link pointing at a document.')
@AdditionalProperties(false)
export class DocumentBacklink {
    @Description('Link id (`kb.yaml`) of the knowledge base the linking document is in.')
    @Required()
    @Example('development')
    public kb: string;

    @Description('Id (path) of the linking document.')
    @Required()
    @Example('content/notes/2026-01-01-configmap-env-restart.md')
    public id: string;

    @Description('The heading of this document the link names, when it names one.')
    @Required()
    @Nullable(String)
    public anchor: string | null;

    @Description('`body` or `frontmatter:<key>`.')
    @Required()
    @Example('body')
    public origin: string;
}
