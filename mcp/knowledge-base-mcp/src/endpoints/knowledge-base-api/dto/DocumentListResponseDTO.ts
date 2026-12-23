import { AdditionalProperties, CollectionOf, Nullable } from '@tsed/schema';
import { DocumentListItemDTO } from './DocumentListItemDTO.js';

/** `GET /documents/list` response: one page. */
@AdditionalProperties(false)
export class DocumentListResponseDTO {
    @CollectionOf(DocumentListItemDTO) public documents: DocumentListItemDTO[];
    /** Null on the last page. */
    @Nullable(String) public nextCursor: string | null;
}
