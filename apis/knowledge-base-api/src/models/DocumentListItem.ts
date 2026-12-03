import { AdditionalProperties, Description, Example, Nullable, Property, Required } from '@tsed/schema';

@Description('One document of a listing: what it is, without its content.')
@AdditionalProperties(false)
export class DocumentListItem {
    @Required()
    @Example('development')
    public kb: string;

    @Description('Document id (externalId) — for git, the file\'s path. Pass it to GET /documents as `id`.')
    @Required()
    @Example('work/2026-01-07-example/spec.md')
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

    @Required()
    @Property(Object)
    public metadata: Record<string, unknown>;
}
