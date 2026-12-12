import { AdditionalProperties, Name, Nullable, Property } from '@tsed/schema';

/** One search result row, before fusion scores are attached. */
@AdditionalProperties(false)
export class SearchHitDTO {
    /** Chunk id, `bigint` as text. */
    @Property() public id: string;
    @Property() public kb: string;
    @Property() @Name('external_id') public externalId: string;
    @Property() public anchor: string;
    @Nullable(String) public title: string | null;
    @Property() public heading: string;
    @Property() public snippet: string;
    @Nullable(String) public date: string | null;
    @Nullable(String) public url: string | null;
    @Property(Object) public metadata: Record<string, unknown>;
    @Property(Object) public computed: Record<string, unknown>;
    /** `status: deprecated`, or naming its replacement in `superseded_by`: moved to the end of the results, not dropped. */
    @Property() public demoted: boolean;
}
