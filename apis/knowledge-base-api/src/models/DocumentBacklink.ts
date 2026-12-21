import { AdditionalProperties, Description, Example, Nullable, Optional, Required } from '@tsed/schema';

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

    @Description('Title of the linking document; null when no indexed document is behind the link, or its knowledge base is not readable by the caller.')
    @Required()
    @Nullable(String)
    public title: string | null;

    @Description('With `include=metadata`: the frontmatter of the linking document; null as `title` is.')
    @Optional()
    @Nullable(Object)
    public metadata?: Record<string, unknown> | null;

    @Description('With `include=computed`: what the source derived from where the linking document lives; null as `title` is.')
    @Optional()
    @Nullable(Object)
    public computed?: Record<string, unknown> | null;
}
