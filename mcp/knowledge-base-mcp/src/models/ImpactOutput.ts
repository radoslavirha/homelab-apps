import { AdditionalProperties, CollectionOf, Description, Required } from '@tsed/schema';
import { DocumentDependent } from './DocumentDependent.js';

@AdditionalProperties(false)
@Description('The documents that depend on the ones asked about.')
export class ImpactOutput {
    @Description('Nearest first, each document once, from any knowledge base; those asked about are left out. Empty when no published document declares a dependency on them.')
    @Required()
    @CollectionOf(DocumentDependent)
    public dependents: DocumentDependent[];
}
