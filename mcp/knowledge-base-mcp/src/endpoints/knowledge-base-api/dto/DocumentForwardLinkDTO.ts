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

    /** Title of the target; null when no indexed document is behind the link, or its knowledge base is not readable. */
    @Nullable(String) public title: string | null;
    /** Frontmatter of the target, only with `include=metadata`; null as `title` is. */
    @Nullable(Object) public metadata?: Record<string, unknown> | null;
    /** Derived fields of the target, only with `include=computed`; null as `title` is. */
    @Nullable(Object) public computed?: Record<string, unknown> | null;
}
