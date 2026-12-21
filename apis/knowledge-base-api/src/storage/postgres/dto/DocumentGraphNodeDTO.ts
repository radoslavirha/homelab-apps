import { AdditionalProperties, Name, Nullable, Property } from '@tsed/schema';

/** A `documents` row as the graph reads it, without its content. */
@AdditionalProperties(false)
export class DocumentGraphNodeDTO {
    @Property() public kb: string;
    @Property() @Name('external_id') public externalId: string;
    @Nullable(String) public title: string | null;
    @Property(Object) public metadata: Record<string, unknown>;
    @Property(Object) public computed: Record<string, unknown>;
}
