import { Injectable } from '@tsed/di';
import { Tool } from '@tsed/platform-mcp';
import { Description, Returns } from '@tsed/schema';
import { RequireRole } from '../auth/RequireRole.js';
import { GraphHandler } from '../handlers/GraphHandler.js';
import { KnowledgeBaseRole } from '../models/config/KnowledgeBaseRole.enum.js';
import { GraphInput } from '../models/GraphInput.js';
import { GraphOutput } from '../models/GraphOutput.js';

@Injectable()
export class GraphTool {
    public constructor(private readonly handler: GraphHandler) {}

    @Tool('graph', { title: 'Link graph lists', annotations: { readOnlyHint: true, openWorldHint: false } })
    @Description(
        'Lists taken from the links between the documents of the knowledge base, to find what to fix or read first: ' +
        '`orphans` (documents nothing links to, or that link to nothing; `mode` picks which), `hubs` (the ten documents most linked to) ' +
        'or `dead` (links whose target is not indexed, with why). Each document comes with the `id` that `read` and `links` take. ' +
        'Live links to other knowledge bases are not counted; a dead link into one is listed.'
    )
    @RequireRole(KnowledgeBaseRole.Reader)
    @Returns(200, GraphOutput)
    public graph(input: GraphInput): Promise<GraphOutput> {
        return this.handler.execute(input);
    }
}
