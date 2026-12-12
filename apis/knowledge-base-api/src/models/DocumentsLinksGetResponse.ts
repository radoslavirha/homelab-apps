import { AdditionalProperties, CollectionOf, Description, Required } from '@tsed/schema';
import { DocumentBacklink } from './DocumentBacklink.js';
import { DocumentForwardLink } from './DocumentForwardLink.js';

@Description('A document\'s links, both ways.')
@AdditionalProperties(false)
export class DocumentsLinksGetResponse {
    @Description('The links written in the document, in the order written.')
    @Required()
    @CollectionOf(DocumentForwardLink)
    public forward: DocumentForwardLink[];

    @Description('The links pointing at the document, from any knowledge base, whatever the caller may read.')
    @Required()
    @CollectionOf(DocumentBacklink)
    public backlinks: DocumentBacklink[];
}
