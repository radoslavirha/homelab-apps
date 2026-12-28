import { Injectable } from '@tsed/di';
import { Tool } from '@tsed/platform-mcp';
import { Description, Returns } from '@tsed/schema';
import { RequireRole } from '../auth/RequireRole.js';
import { ListHandler } from '../handlers/ListHandler.js';
import { KnowledgeBaseRole } from '../models/config/KnowledgeBaseRole.enum.js';
import { ListInput } from '../models/ListInput.js';
import { ListOutput } from '../models/ListOutput.js';

@Injectable()
export class ListTool {
    public constructor(private readonly handler: ListHandler) {}

    @Tool('list', { title: 'List documents', annotations: { readOnlyHint: true, openWorldHint: false } })
    @Description(
        'List the documents of this knowledge base, narrowed by a metadata `filter` and an id `prefix`. ' +
        'Unlike `search`, which returns only the best matches, this is complete: every matching document, ' +
        'ordered by id, a page at a time — follow `nextCursor` until it is null. ' +
        'Use it to answer "which documents are still draft?" or "what is under this folder?"; use `search` for a question. ' +
        'Returns the `id` and `title` of each document, which is enough to choose what to `read`. ' +
        '`metadata: true` adds `version`, `url`, `metadata` (frontmatter as written) and `computed` (derived from the path); a long page may then be too large to read.'
    )
    @RequireRole(KnowledgeBaseRole.Reader)
    @Returns(200, ListOutput)
    public list(input: ListInput): Promise<ListOutput> {
        return this.handler.execute(input);
    }
}
