import { AdditionalProperties, CollectionOf, Description, Required } from '@tsed/schema';
import { KnowledgeBaseSummary } from './KnowledgeBaseSummary.js';

@Description('Every knowledge base the caller may read.')
@AdditionalProperties(false)
export class KnowledgeBasesGetResponse {
    @Required()
    @CollectionOf(KnowledgeBaseSummary)
    public knowledgeBases: KnowledgeBaseSummary[];
}
