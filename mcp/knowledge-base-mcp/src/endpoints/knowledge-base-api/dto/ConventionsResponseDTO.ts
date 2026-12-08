import { AdditionalProperties, Nullable, Property } from '@tsed/schema';

/** `GET /conventions` response: the knowledge base's id and conventions file; the file's fields are null when it names none. */
@AdditionalProperties(false)
export class ConventionsResponseDTO {
    @Property() public kb: string;
    @Property() public id: string;
    @Nullable(String) public path: string | null;
    @Nullable(String) public markdown: string | null;
    @Nullable(String) public version: string | null;
}
