import { AdditionalProperties, Property } from '@tsed/schema';

/** `GET /documents/links` query parameters. */
@AdditionalProperties(false)
export class DocumentLinksQueryDTO {
    /** An `externalId`, without an anchor. */
    @Property() public id: string;
    @Property() public kb: string;
    /** `metadata,computed` adds each linked document's frontmatter and derived fields. */
    @Property() public include?: string;
}
