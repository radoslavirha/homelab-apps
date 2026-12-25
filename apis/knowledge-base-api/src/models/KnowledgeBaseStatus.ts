import { AdditionalProperties, CollectionOf, Description, Enum, Example, Format, Nullable, Required } from '@tsed/schema';
import { AreaCount } from './AreaCount.js';
import { KnowledgeBaseLayout } from './config/KnowledgeBaseLayout.enum.js';
import { LastRunStatus } from './LastRunStatus.js';
import { ModelStatus } from './ModelStatus.js';
import { RulesStatus } from './RulesStatus.js';

@Description('Index state of one knowledge base.')
@AdditionalProperties(false)
export class KnowledgeBaseStatus {
    @Required()
    @Example('development')
    public id: string;

    @Required()
    @Example('GIT')
    public source: string;

    @Description('The id prefix of the content root, which is indexed and writable (git: a folder); `null` for a source without roots.')
    @Required()
    @Nullable(String)
    @Example('content/')
    public contentRoot: string | null;

    @Description('The id prefix of the read-only copies of other repositories\' docs, indexed beside `contentRoot`; `null` when unset.')
    @Required()
    @Nullable(String)
    @Example('copies/')
    public mirrorRoot: string | null;

    @Description('The convention the content root follows, whose path rules the indexer applies; `null` when the knowledge base sets none.')
    @Required()
    @Nullable(String)
    @Enum(KnowledgeBaseLayout)
    @Example(KnowledgeBaseLayout.OkfV03)
    public layout: KnowledgeBaseLayout | null;

    @Description('Where the next run starts — for git, the indexed commit.')
    @Required()
    @Nullable(String)
    public cursor: string | null;

    @Description('The rules at `cursor`; `null` before the first run.')
    @Required()
    @Nullable(RulesStatus)
    public rules: RulesStatus | null;

    @Required()
    @Nullable(LastRunStatus)
    public lastRun: LastRunStatus | null;

    @Required()
    @Nullable(Date)
    @Format('date-time')
    public lastSuccessAt: Date | null;

    @Required()
    public documents: number;

    @Required()
    public chunks: number;

    @Required()
    @CollectionOf(AreaCount)
    public areas: AreaCount[];

    @Required()
    @CollectionOf(ModelStatus)
    public models: ModelStatus[];
}
