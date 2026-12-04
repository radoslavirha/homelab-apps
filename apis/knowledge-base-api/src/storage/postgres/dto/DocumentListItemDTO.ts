import { AdditionalProperties, Name, Nullable, Property } from '@tsed/schema';

/** A `documents` row as a listing reads it: no content, no date. */
@AdditionalProperties(false)
export class DocumentListItemDTO {
    @Property() public kb: string;
    @Property() @Name('external_id') public externalId: string;
    @Nullable(String) public title: string | null;
    @Nullable(String) public url: string | null;
    @Property() public version: string;
    @Property(Object) public metadata: Record<string, unknown>;
    @Property(Object) public computed: Record<string, unknown>;
}
