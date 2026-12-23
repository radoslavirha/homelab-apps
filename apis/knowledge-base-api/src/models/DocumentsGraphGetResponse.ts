import { AdditionalProperties, CollectionOf, Description, Required } from '@tsed/schema';
import { GraphHub } from './GraphHub.js';
import { GraphLink } from './GraphLink.js';
import { GraphNode } from './GraphNode.js';

@Description('The links between documents as a graph, in the shape of d3-force, graphology and Cytoscape: nodes and links.')
@AdditionalProperties(false)
export class DocumentsGraphGetResponse {
    @Description('Documents, then link targets that are missing, then one per hidden knowledge base, then with `include=external` one per URL.')
    @Required()
    @CollectionOf(GraphNode)
    public nodes: GraphNode[];

    @Description('One per distinct (source, target). A link to a document of a knowledge base outside a `kb` slice is left out. Links to a URL only with `include=external`.')
    @Required()
    @CollectionOf(GraphLink)
    public links: GraphLink[];

    @Description('Ids of documents with no link in and none out, within this graph.')
    @Required()
    @CollectionOf(String)
    public orphans: string[];

    @Description('The ten documents most linked to, most first.')
    @Required()
    @CollectionOf(GraphHub)
    public hubs: GraphHub[];
}
