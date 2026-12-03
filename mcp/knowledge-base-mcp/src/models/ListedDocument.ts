import { Description, Nullable, Property, Required } from '@tsed/schema';

@Description('One document, without its content.')
export class ListedDocument {
    @Description('Document id (its path); pass it to `read` for the whole document.')
    @Required()
    @Property()
    public id: string;

    @Nullable(String)
    public title: string | null;

    @Description('Its version: what `write_document` or `delete_document` passes to change it. Opaque.')
    @Required()
    @Property()
    public version: string;

    @Description('Link to the original at the indexed revision, when the source has one.')
    @Nullable(String)
    public url: string | null;

    @Description('Source-specific fields: area, type, status, repos, supersedes, …')
    @Required()
    @Property(Object)
    public metadata: Record<string, unknown>;
}
