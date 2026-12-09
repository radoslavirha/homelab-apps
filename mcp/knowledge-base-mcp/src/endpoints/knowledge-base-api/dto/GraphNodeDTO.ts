import { AdditionalProperties, Nullable, Optional, Property } from '@tsed/schema';

/** One node of a `GET /documents/graph` response: a document, a missing target, or a hidden knowledge base. */
@AdditionalProperties(false)
export class GraphNodeDTO {
    /** `kb:<link id>/<document id>`; `kb:<link id>` for a hidden knowledge base. */
    @Property() public id: string;
    /** `doc`, `missing` or `hidden`. */
    @Property() public kind: string;
    @Property() public kb: string;
    @Optional() @Property(String) public docId?: string;
    @Optional() @Nullable(String) public title?: string | null;
    @Optional() @Nullable(String) public type?: string | null;
    @Optional() @Nullable(String) public area?: string | null;
    @Optional() @Property(Number) public in?: number;
    @Optional() @Property(Number) public out?: number;
    @Optional() @Property(Number) public external?: number;
    /** Why a `missing` node is not there. */
    @Optional() @Property(String) public reason?: string;
}
