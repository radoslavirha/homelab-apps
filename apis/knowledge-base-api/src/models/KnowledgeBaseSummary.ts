import { AdditionalProperties, Description, Enum, Example, Optional, Property, Required } from '@tsed/schema';
import { KnowledgeBaseLayout } from './config/KnowledgeBaseLayout.enum.js';
import { KnowledgeBaseRole } from './config/KnowledgeBaseRole.enum.js';
import { KnowledgeBaseSource } from './config/KnowledgeBaseSource.enum.js';
import { KnowledgeBaseGitSummary } from './KnowledgeBaseGitSummary.js';

@Description('One knowledge base the caller may read, and where its documents come from.')
@AdditionalProperties(false)
export class KnowledgeBaseSummary {
    @Description('The local handle: what `kb` takes.')
    @Required()
    @Example('development')
    public id: string;

    @Description('The id the knowledge base declares in `kb.yaml`: what links and graph nodes name.')
    @Required()
    @Example('development')
    public linkId: string;

    @Description('The highest level the caller holds in it.')
    @Required()
    @Enum(KnowledgeBaseRole)
    @Example(KnowledgeBaseRole.Reader)
    public level: KnowledgeBaseRole;

    @Description('The convention the content follows; absent when it follows none.')
    @Optional()
    @Enum(KnowledgeBaseLayout)
    @Example(KnowledgeBaseLayout.OkfV03)
    public layout?: KnowledgeBaseLayout;

    @Description('Where the documents come from. Says which block describes the source.')
    @Required()
    @Enum(KnowledgeBaseSource)
    @Example(KnowledgeBaseSource.Git)
    public source: KnowledgeBaseSource;

    @Description('Only when `source` is `GIT`; absent while the repository cannot be looked up.')
    @Optional()
    @Property(KnowledgeBaseGitSummary)
    public git?: KnowledgeBaseGitSummary;
}
