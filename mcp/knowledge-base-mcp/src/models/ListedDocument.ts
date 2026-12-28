import { Description, Nullable, Optional, Property, Required } from '@tsed/schema';

@Description('One document, without its content.')
export class ListedDocument {
    @Description('Document id (its path); pass it to `read` for the whole document.')
    @Required()
    @Property()
    public id: string;

    @Nullable(String)
    public title: string | null;

    @Description('Its version: what `write` or `delete` passes to change it. Opaque. Only with `metadata: true`.')
    @Optional()
    @Property()
    public version?: string;

    @Description('Link to the original at the indexed revision, null when the source has none. Only with `metadata: true`.')
    @Optional()
    @Nullable(String)
    public url?: string | null;

    @Description('Its frontmatter, as written. Only with `metadata: true`.')
    @Optional()
    @Property(Object)
    public metadata?: Record<string, unknown>;

    @Description('What the knowledge base derived from where the document lives, kept apart from `metadata`: `area`, `repos`, … Filters match these too. Only with `metadata: true`.')
    @Optional()
    @Property(Object)
    public computed?: Record<string, unknown>;
}
