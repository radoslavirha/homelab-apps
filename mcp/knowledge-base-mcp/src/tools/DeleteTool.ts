import type { CallToolResult } from '@modelcontextprotocol/server';
import { Injectable } from '@tsed/di';
import { Tool } from '@tsed/platform-mcp';
import { Description, Returns } from '@tsed/schema';
import { RequireRole } from '../auth/RequireRole.js';
import { DeleteHandler } from '../handlers/DeleteHandler.js';
import { KnowledgeBaseRole } from '../models/config/KnowledgeBaseRole.enum.js';
import { DeleteInput } from '../models/DeleteInput.js';
import { DeleteOutput } from '../models/DeleteOutput.js';

@Injectable()
export class DeleteTool {
    public constructor(private readonly handler: DeleteHandler) {}

    @Tool('delete', { title: 'Delete a document', annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: false } })
    @Description(
        'Delete one document under the knowledge base\'s content root: one change, made for the signed-in user, with ' +
        'the reason in it. The source\'s history keeps the document. ' +
        'Only for a mistake or a dead document; whether a changed one is rewritten, replaced or deleted is the knowledge ' +
        'base\'s convention (`conventions`). ' +
        'Before calling, tell the user which document goes and why, and get their yes. ' +
        'Pass the version you read or last wrote. If the document changed meanwhile, the result is an error holding it under ' +
        '`current`: show the user, and delete with `current.version` only if they still want it gone. ' +
        'After a timeout or a server error (5xx) the delete may have landed: `read` the document before retrying.'
    )
    @RequireRole(KnowledgeBaseRole.Editor)
    @Returns(200, DeleteOutput)
    public delete(input: DeleteInput): Promise<DeleteOutput | CallToolResult> {
        return this.handler.execute(input);
    }
}
