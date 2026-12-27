import { AdditionalProperties, CollectionOf, Nullable, Property } from '@tsed/schema';
import { DocumentReferenceDTO } from './DocumentReferenceDTO.js';

/** One document of a `GET /documents/impact` response. */
@AdditionalProperties(false)
export class DocumentDependentDTO {
    /** The knowledge base's link id. */
    @Property() public kb: string;
    @Property() public id: string;
    /** Null when it has none, or its knowledge base is not readable. */
    @Nullable(String) public title: string | null;
    @Property() public distance: number;
    @CollectionOf(DocumentReferenceDTO) public via: DocumentReferenceDTO[];
    /** Its frontmatter, only with `include=metadata`; null when its knowledge base is not readable. */
    @Nullable(Object) public metadata?: Record<string, unknown> | null;
}
