import type { GraphHubDTO } from './GraphHubDTO.js';
import type { GraphLinkDTO } from './GraphLinkDTO.js';
import type { GraphNodeDTO } from './GraphNodeDTO.js';

/** `GET /documents/graph` */
export interface DocumentsGraphGetResponseDTO {
    nodes: GraphNodeDTO[];
    links: GraphLinkDTO[];
    orphans: string[];
    hubs: GraphHubDTO[];
}
