import { Injectable } from '@tsed/di';
import { Tool } from '@tsed/platform-mcp';
import { Description, Returns } from '@tsed/schema';
import { RequireRole } from '../auth/RequireRole.js';
import { LinkAuditHandler } from '../handlers/LinkAuditHandler.js';
import { KnowledgeBaseRole } from '../models/config/KnowledgeBaseRole.enum.js';
import { LinkAuditInput } from '../models/LinkAuditInput.js';
import { LinkAuditOutput } from '../models/LinkAuditOutput.js';

@Injectable()
export class LinkAuditTool {
    public constructor(private readonly handler: LinkAuditHandler) {}

    @Tool('link_audit', { title: 'Link audit', annotations: { readOnlyHint: true, openWorldHint: false } })
    @Description(
        'Not the neighbours of a document: use `links` for those. Lists taken from the links between the documents of the knowledge base, to find what to fix or read first: ' +
        '`orphans` (documents nothing links to, or that link to nothing; `mode` picks which), `hubs` (the ten documents most linked to) ' +
        'or `dead` (links whose target is not indexed, with why). Each document comes with the `id` that `read` and `links` take. ' +
        'Live links to other knowledge bases are not counted; a dead link into one is listed.'
    )
    @RequireRole(KnowledgeBaseRole.Reader)
    @Returns(200, LinkAuditOutput)
    public linkAudit(input: LinkAuditInput): Promise<LinkAuditOutput> {
        return this.handler.execute(input);
    }
}
