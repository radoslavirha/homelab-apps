import { AdditionalProperties, Nullable, Property } from '@tsed/schema';

/** One document of a `GET /documents/list` page. */
@AdditionalProperties(false)
export class DocumentListItemDTO {
    @Property() public kb: string;
    /** The document id (`externalId`). */
    @Property() public path: string;
    @Nullable(String) public title: string | null;
    @Property() public version: string;
    @Nullable(String) public url: string | null;
    /** Frontmatter as written. */
    @Property(Object) public metadata: Record<string, unknown>;
    /** What the source derived from the document's path (`area`, `repos`, …). */
    @Property(Object) public computed: Record<string, unknown>;
}
