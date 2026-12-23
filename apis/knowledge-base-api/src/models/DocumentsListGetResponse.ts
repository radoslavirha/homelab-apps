import { AdditionalProperties, CollectionOf, Description, Nullable, Required } from '@tsed/schema';
import { DocumentListItem } from './DocumentListItem.js';

@Description('One page of the documents that match, ordered by knowledge base and path. Every match is listed across the pages: nothing is ranked or cut off.')
@AdditionalProperties(false)
export class DocumentsListGetResponse {
    @Required()
    @CollectionOf(DocumentListItem)
    public documents: DocumentListItem[];

    @Description('Pass it as `cursor` for the next page; null on the last page.')
    @Required()
    @Nullable(String)
    public nextCursor: string | null;
}
