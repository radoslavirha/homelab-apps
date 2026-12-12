import { Description, MinLength, Nullable, Property, Required } from '@tsed/schema';

@Description('One whole document.')
export class ReadOutput {
    @Required()
    @Property()
    public id: string;

    @Nullable(String)
    public title: string | null;

    @Nullable(String)
    public date: string | null;

    @Description('Its frontmatter, as written.')
    @Required()
    @Property(Object)
    public metadata: Record<string, unknown>;

    @Description('What the knowledge base derived from where the document lives, kept apart from `metadata`: `area`, `repos`, … `search` and `list` filters match these too.')
    @Required()
    @Property(Object)
    public computed: Record<string, unknown>;

    @Description('Its version: what `write` or `delete` passes to change it. Opaque.')
    @Required()
    @Property()
    public version: string;

    // Not `content`: platform-mcp passes any result with a `content` key through as a finished
    // MCP result, without the structured content the output schema promises.
    @Description('The whole document, as markdown; empty for a document that is only frontmatter.')
    @Required()
    // See SearchHit.heading: an empty string is allowed this way, not with `@Allow('')`.
    @MinLength(0)
    @Property()
    public markdown: string;
}
