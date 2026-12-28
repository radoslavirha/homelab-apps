import { AdditionalProperties, Name, Property } from '@tsed/schema';

/** Which document, without anything of it. */
@AdditionalProperties(false)
export class DocumentReferenceDTO {
    @Property() public kb: string;
    @Property() @Name('external_id') public externalId: string;
}
