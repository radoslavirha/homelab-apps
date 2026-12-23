import { AdditionalProperties, Property } from '@tsed/schema';

/** A document many others link to, in a `GET /documents/graph` response. */
@AdditionalProperties(false)
export class GraphHubDTO {
    @Property() public id: string;
    @Property() public in: number;
}
