import { AdditionalProperties, Name, Nullable, Property } from '@tsed/schema';

/** A link pointing at a document: the document it is written in, and how. */
@AdditionalProperties(false)
export class DocumentBacklinkDTO {
    @Property() public kb: string;
    @Property() @Name('external_id') public externalId: string;
    @Nullable(String) public anchor: string | null;
    @Property() public origin: string;
}
