import { Injectable } from '@tsed/di';
import { Tool } from '@tsed/platform-mcp';
import { Description, Returns } from '@tsed/schema';
import { RequireRole } from '../auth/RequireRole.js';
import { LinksHandler } from '../handlers/LinksHandler.js';
import { KnowledgeBaseRole } from '../models/config/KnowledgeBaseRole.enum.js';
import { LinksInput } from '../models/LinksInput.js';
import { LinksOutput } from '../models/LinksOutput.js';

@Injectable()
export class LinksTool {
    public constructor(private readonly handler: LinksHandler) {}

    @Tool('links', { title: 'Links of a document', annotations: { readOnlyHint: true, openWorldHint: false } })
    @Description(
        'The links of one document of the knowledge base, by the `id` of a `search` hit or a `list` entry, both ways: ' +
        '`forward`, the links written in it, each with whether its target is indexed and its `title` (null when no indexed document is behind it, or when it is in a knowledge base you cannot read), and `backlinks`, the documents ' +
        'that link to it, from any knowledge base, with their `title`. `metadata: true` adds the frontmatter as written (`metadata`) and `computed` of the document behind each link, null where `title` is. A link names its knowledge base by link id (`kb`, see `conventions`); ' +
        '`read` reaches only the documents of this one. ' +
        'For orphans, hubs and dead links of the whole knowledge base use `link_audit`.'
    )
    @RequireRole(KnowledgeBaseRole.Reader)
    @Returns(200, LinksOutput)
    public links(input: LinksInput): Promise<LinksOutput> {
        return this.handler.execute(input);
    }
}
