import { Description, Nullable, Optional, Property, Required, Schema } from '@tsed/schema';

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

    @Description('Title of the linking document; null when its knowledge base is not readable by the caller.')
    @Nullable(String)
    public title: string | null;

    @Description('Frontmatter of the document that links here, as written; only with `metadata: true`. Null when `title` is.')
    @Optional()
    @Schema({ type: ['object', 'null'] })
    public metadata?: Record<string, unknown> | null;

    @Description('What the knowledge base derived from where that document lives; only with `metadata: true`. Null when `title` is.')
    @Optional()
    @Schema({ type: ['object', 'null'] })
    public computed?: Record<string, unknown> | null;
}
