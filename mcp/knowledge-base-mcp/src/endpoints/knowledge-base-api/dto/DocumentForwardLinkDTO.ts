import { AdditionalProperties, Nullable, Property } from '@tsed/schema';

/** One link written in the document of a `GET /documents/links` response. */
@AdditionalProperties(false)
export class DocumentForwardLinkDTO {
    /** The target knowledge base's link id; null for an external link. */
    @Nullable(String) public kb: string | null;
    @Nullable(String) public id: string | null;
    @Nullable(String) public url: string | null;
    @Nullable(String) public anchor: string | null;
    @Property() public origin: string;
    /** Null for an external link. */
    @Nullable(Boolean) public exists: boolean | null;
    @Nullable(String) public reason: string | null;
}
