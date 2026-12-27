import { AdditionalProperties, Property } from '@tsed/schema';

/** Which document, in a `GET /documents/impact` response. */
@AdditionalProperties(false)
export class DocumentReferenceDTO {
    /** The knowledge base's link id. */
    @Property() public kb: string;
    @Property() public id: string;
}
