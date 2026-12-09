import { AdditionalProperties, Property } from '@tsed/schema';

/** Links from one node to another in a `GET /documents/graph` response. */
@AdditionalProperties(false)
export class GraphLinkDTO {
    @Property() public source: string;
    @Property() public target: string;
    @Property() public count: number;
}
