import { AdditionalProperties, Name, Nullable, Property } from '@tsed/schema';

/** A `document_links` row without its source document, which the repository fills in. */
@AdditionalProperties(false)
export class DocumentLinkDTO {
    /** The `kb.yaml` id a `kb:` link names; `null` for the source's own knowledge base and for external links. */
    @Nullable(String) @Name('target_kb') public targetKb: string | null;
    /** The target's read id; for an external link, the URL as written. */
    @Property() public target: string;
    /** The URL of an external link; `null` for every other. */
    @Nullable(String) public url: string | null;
    @Nullable(String) public anchor: string | null;
    /** `body` or `frontmatter:<key>`. */
    @Property() public origin: string;
    /** What the target was at index time: `internal`, `kb`, `external` or `outside-mirror`. */
    @Property() public state: string;
    /** Whether the source document declares that it depends on the target. */
    @Property() public dependency: boolean;
}
