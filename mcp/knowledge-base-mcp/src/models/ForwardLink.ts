import { Description, Nullable, Optional, Property, Required, Schema } from '@tsed/schema';

@Description('One link written in the document.')
export class ForwardLink {
    @Description('Link id of the target\'s knowledge base, as its `conventions` show it; null for an external link.')
    @Nullable(String)
    public kb: string | null;

    @Description('The target\'s document id (path); null for an external link.')
    @Nullable(String)
    public id: string | null;

    @Description('The URL of an external link; null for every other.')
    @Nullable(String)
    public url: string | null;

    @Description('The heading after `#`, never checked.')
    @Nullable(String)
    public anchor: string | null;

    @Description('Where the link is written: `body` or `frontmatter:<key>`.')
    @Required()
    @Property()
    public origin: string;

    @Description('Whether the target is indexed now; null for an external link, which is never fetched.')
    @Nullable(Boolean)
    public exists: boolean | null;

    @Description('Why the target is not there (`missing`, `unknown-kb`, `outside-mirror`); null when it is, and for an external link.')
    @Nullable(String)
    public reason: string | null;

    @Description('Title of the target document; null when no indexed document is behind the link (`missing`, `outside-mirror`, `unknown-kb`, external) or its knowledge base is not readable by the caller.')
    @Nullable(String)
    public title: string | null;

    @Description('Frontmatter of the document behind the link, as written; only with `metadata: true`. Null when `title` is.')
    @Optional()
    @Schema({ type: ['object', 'null'] })
    public metadata?: Record<string, unknown> | null;

    @Description('What the knowledge base derived from where that document lives; only with `metadata: true`. Null when `title` is.')
    @Optional()
    @Schema({ type: ['object', 'null'] })
    public computed?: Record<string, unknown> | null;
}
