import { AdditionalProperties, Name, Nullable, Property } from '@tsed/schema';

/** The `document_links` rows of one document to one target, counted, with whether the target is indexed now. */
@AdditionalProperties(false)
export class DocumentGraphLinkDTO {
    @Property() @Name('source_kb') public sourceKb: string;
    @Property() @Name('source_id') public sourceId: string;
    @Nullable(String) @Name('target_kb') public targetKb: string | null;
    @Property() public target: string;
    @Property() public state: string;
    @Property() public count: number;
    @Property() @Name('target_exists') public targetExists: boolean;
}
