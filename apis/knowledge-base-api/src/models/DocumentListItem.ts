import { AdditionalProperties, Description, Example, Nullable, Property, Required } from '@tsed/schema';

@Description('One document of a listing: what it is, without its content.')
@AdditionalProperties(false)
export class DocumentListItem {
    @Required()
    @Example('development')
    public kb: string;

    @Description('Document id (externalId) — for git, the file\'s path. Pass it to GET /documents as `id`.')
    @Required()
    @Example('content/specs/2026-01-07-example/spec.md')
    public path: string;

    @Required()
    @Nullable(String)
    public title: string | null;

    @Description('Indexed revision — for git, the file\'s blob SHA.')
    @Required()
    public version: string;

    @Description('Link to the original at the indexed revision.')
    @Required()
    @Nullable(String)
    public url: string | null;

    @Description('What the document says about itself — for git, its frontmatter, as written.')
    @Required()
    @Property(Object)
    public metadata: Record<string, unknown>;

    @Description('What the source derived from where the document lives, kept apart from `metadata` — for git, `area` (the first folder inside the content root, or the mirror root\'s own name) and, under `<mirrorRoot><repo>/`, `repos`. Filters match these as well.')
    @Required()
    @Property(Object)
    public computed: Record<string, unknown>;
}
