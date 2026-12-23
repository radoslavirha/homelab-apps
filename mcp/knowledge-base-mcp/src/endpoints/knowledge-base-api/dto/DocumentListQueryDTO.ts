import { AdditionalProperties, Property } from '@tsed/schema';

/** `GET /documents/list` query parameters. */
@AdditionalProperties(false)
export class DocumentListQueryDTO {
    @Property() public kb?: string;
    /** `key:value,…` on metadata, as for `/search`. */
    @Property() public filter?: string;
    /** Path prefix. */
    @Property() public prefix?: string;
    /** `nextCursor` of the previous page. */
    @Property() public cursor?: string;
    @Property() public limit?: number;
}
