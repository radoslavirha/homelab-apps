import { AdditionalProperties, Nullable, Optional, Property } from '@tsed/schema';

/** One node of a `GET /documents/graph` response: a document, a missing target, a hidden knowledge base, or an external URL. */
@AdditionalProperties(false)
export class GraphNodeDTO {
    /** `kb:<link id>/<document id>`; `kb:<link id>` for a hidden knowledge base; the URL as written for an external node. */
    @Property() public id: string;
    /** `doc`, `missing`, `hidden` or `external`. */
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
