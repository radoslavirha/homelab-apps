import { AdditionalProperties, CollectionOf } from '@tsed/schema';
import { DocumentBacklinkDTO } from './DocumentBacklinkDTO.js';
import { DocumentForwardLinkDTO } from './DocumentForwardLinkDTO.js';

/** `GET /documents/links` response. */
@AdditionalProperties(false)
export class DocumentLinksResponseDTO {
    @CollectionOf(DocumentForwardLinkDTO) public forward: DocumentForwardLinkDTO[];
    @CollectionOf(DocumentBacklinkDTO) public backlinks: DocumentBacklinkDTO[];
}
