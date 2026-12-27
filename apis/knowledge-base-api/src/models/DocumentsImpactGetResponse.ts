import { AdditionalProperties, CollectionOf, Description, Required } from '@tsed/schema';
import { DocumentDependent } from './DocumentDependent.js';

@Description('Every document that depends on the ones asked about.')
@AdditionalProperties(false)
export class DocumentsImpactGetResponse {
    @Description('Ordered by `distance`, `kb` and `id`, each document once, from any knowledge base, whatever the caller may read. Empty when no document declares a dependency.')
    @Required()
    @CollectionOf(DocumentDependent)
    public dependents: DocumentDependent[];
}
