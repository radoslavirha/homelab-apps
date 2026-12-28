import { AdditionalProperties, CollectionOf, Name, Nullable, Optional, Property } from '@tsed/schema';
import { DocumentReferenceDTO } from './DocumentReferenceDTO.js';

/** A document that depends on the ones asked about, directly or through others. */
@AdditionalProperties(false)
export class DocumentDependentDTO {
    @Property() public kb: string;
    @Property() @Name('external_id') public externalId: string;
    @Nullable(String) public title: string | null;
    /** Only when asked for. */
    @Optional() @Property(Object) public metadata?: Record<string, unknown>;
    /** The documents it declares a dependency on, only those asked about and their dependents. */
    @CollectionOf(DocumentReferenceDTO) @Name('depends_on') public dependsOn: DocumentReferenceDTO[];
}
