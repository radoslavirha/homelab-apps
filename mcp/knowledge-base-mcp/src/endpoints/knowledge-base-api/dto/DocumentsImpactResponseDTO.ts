import { AdditionalProperties, CollectionOf } from '@tsed/schema';
import { DocumentDependentDTO } from './DocumentDependentDTO.js';

/** `GET /documents/impact` response. */
@AdditionalProperties(false)
export class DocumentsImpactResponseDTO {
    @CollectionOf(DocumentDependentDTO) public dependents: DocumentDependentDTO[];
}
