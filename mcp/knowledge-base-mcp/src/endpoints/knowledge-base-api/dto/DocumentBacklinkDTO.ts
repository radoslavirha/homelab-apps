import { AdditionalProperties, Nullable, Property } from '@tsed/schema';

/** One link pointing at the document of a `GET /documents/links` response. */
@AdditionalProperties(false)
export class DocumentBacklinkDTO {
    /** The linking knowledge base's link id. */
    @Property() public kb: string;
    @Property() public id: string;
    @Nullable(String) public anchor: string | null;
    @Property() public origin: string;
}
