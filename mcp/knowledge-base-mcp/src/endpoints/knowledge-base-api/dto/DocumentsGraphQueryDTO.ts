import { AdditionalProperties, Property } from '@tsed/schema';

/** `GET /documents/graph` query parameters. */
@AdditionalProperties(false)
export class DocumentsGraphQueryDTO {
    /** Comma-separated knowledge base ids. */
    @Property() public kb?: string;
}
