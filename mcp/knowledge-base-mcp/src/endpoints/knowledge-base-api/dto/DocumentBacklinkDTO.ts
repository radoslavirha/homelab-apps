import { AdditionalProperties, Nullable, Property } from '@tsed/schema';

/** One link pointing at the document of a `GET /documents/links` response. */
@AdditionalProperties(false)
export class DocumentBacklinkDTO {
    /** The linking knowledge base's link id. */
    @Property() public kb: string;
    @Property() public id: string;
    @Nullable(String) public anchor: string | null;
    @Property() public origin: string;

    /** Title of the target; null when no indexed document is behind the link, or its knowledge base is not readable. */
    @Nullable(String) public title: string | null;
    /** Frontmatter of the target, only with `include=metadata`; null as `title` is. */
    @Nullable(Object) public metadata?: Record<string, unknown> | null;
    /** Derived fields of the target, only with `include=computed`; null as `title` is. */
    @Nullable(Object) public computed?: Record<string, unknown> | null;
}
