import { AdditionalProperties, Description, Enum, Example, Nullable, Required } from '@tsed/schema';
import { KnowledgeBaseRole } from './config/KnowledgeBaseRole.enum.js';

@Description('One knowledge base the caller may read, and where its documents are published.')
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

    @Description('`owner/name` of the repository; `null` for a source that is not one.')
    @Required()
    @Nullable(String)
    @Example('someone/knowledge-base')
    public repository: string | null;

    @Description('The branch read: the configured one, else the repository\'s default; `null` without a repository.')
    @Required()
    @Nullable(String)
    @Example('main')
    public branch: string | null;

    @Description('The id prefix of the content root; `null` for a source without roots.')
    @Required()
    @Nullable(String)
    @Example('content/')
    public contentRoot: string | null;

    @Description('The id prefix of the read-only copies of other repositories\' docs; `null` when unset.')
    @Required()
    @Nullable(String)
    @Example('copies/')
    public mirrorRoot: string | null;

    @Description('The repository\'s web page; `null` without a repository.')
    @Required()
    @Nullable(String)
    @Example('https://github.com/someone/knowledge-base')
    public webUrl: string | null;
}
