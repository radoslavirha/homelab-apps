import { AdditionalProperties, Description, Example, MinLength, Optional, Pattern, Property, Required } from '@tsed/schema';
import { KNOWLEDGE_BASE_ID_PATTERN } from './KnowledgeBaseId.js';

@Description('A whole document to create or rewrite: any .md path under the knowledge base\'s content root.')
@AdditionalProperties(false)
export class DocumentsPutRequest {
    @Description('Knowledge base id.')
    @Required()
    @Pattern(KNOWLEDGE_BASE_ID_PATTERN)
    @Example('development')
    public kb: string;

    @Description('The path in the repository: any .md path under the content root, e.g. content/users/jdoe/a/b.md. Folders are created when they are new.')
    @Required()
    @MinLength(1)
    @Example('content/users/jdoe/a/b.md')
    public id: string;

    @Description('The whole markdown, frontmatter included.')
    @Required()
    @MinLength(1)
    public content: string;

    @Description('Required to rewrite: the version the change was made to — from GET /documents, the last write, or a 409\'s current document. Absent to create.')
    @Optional()
    @Property(String)
    public version?: string;

    @Description('Why, in a line or a paragraph. The commit message\'s body.')
    @Optional()
    @Property(String)
    public message?: string;
}
