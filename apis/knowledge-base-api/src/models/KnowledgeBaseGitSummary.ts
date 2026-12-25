import { AdditionalProperties, Description, Example, Optional, Property, Required } from '@tsed/schema';

@Description('Where a git knowledge base is published.')
@AdditionalProperties(false)
export class KnowledgeBaseGitSummary {
    @Description('The repository\'s web page.')
    @Required()
    @Example('https://github.com/someone/knowledge-base')
    public webUrl: string;

    @Description('The branch read: the configured one, else the repository\'s default.')
    @Required()
    @Example('main')
    public branch: string;

    @Description('The id prefix of the content root.')
    @Optional()
    @Property(String)
    @Example('content/')
    public contentRoot?: string;
}
