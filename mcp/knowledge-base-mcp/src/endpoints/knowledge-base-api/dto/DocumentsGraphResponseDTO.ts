import { AdditionalProperties, CollectionOf } from '@tsed/schema';
import { GraphHubDTO } from './GraphHubDTO.js';
import { GraphLinkDTO } from './GraphLinkDTO.js';
import { GraphNodeDTO } from './GraphNodeDTO.js';

/** `GET /documents/graph` response. */
@AdditionalProperties(false)
export class DocumentsGraphResponseDTO {
    @CollectionOf(GraphNodeDTO) public nodes: GraphNodeDTO[];
    @CollectionOf(GraphLinkDTO) public links: GraphLinkDTO[];
    /** Node ids of documents with no link in and none out. */
    @CollectionOf(String) public orphans: string[];
    @CollectionOf(GraphHubDTO) public hubs: GraphHubDTO[];
}
