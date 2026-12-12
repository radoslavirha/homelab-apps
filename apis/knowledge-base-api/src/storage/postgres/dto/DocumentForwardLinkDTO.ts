import { AdditionalProperties, Name, Nullable, Property } from '@tsed/schema';

/** A `document_links` row of one document, with whether its target is indexed now. */
@AdditionalProperties(false)
export class DocumentForwardLinkDTO {
    @Nullable(String) @Name('target_kb') public targetKb: string | null;
    @Property() public target: string;
    @Nullable(String) public url: string | null;
    @Nullable(String) public anchor: string | null;
    @Property() public origin: string;
    @Property() public state: string;
    @Property() @Name('target_exists') public targetExists: boolean;
}
