import { AdditionalProperties, CollectionOf, Name, Property } from '@tsed/schema';

/** `GET /documents/impact` query parameters. */
@AdditionalProperties(false)
export class DocumentsImpactQueryDTO {
    @Property() public kb: string;
    /** 1 to 100 `externalId`s, without an anchor; `id` repeats on the wire. */
    @Name('id') @CollectionOf(String) public ids: string[];
    /** `metadata` adds each dependent's frontmatter. */
    @Property() public include?: string;
}
