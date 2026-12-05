import type { CallToolResult } from '@modelcontextprotocol/server';
import { Injectable } from '@tsed/di';
import { Tool } from '@tsed/platform-mcp';
import { Description, Returns } from '@tsed/schema';
import { RequireRole } from '../auth/RequireRole.js';
import { WriteHandler } from '../handlers/WriteHandler.js';
import { KnowledgeBaseRole } from '../models/config/KnowledgeBaseRole.enum.js';
import { WriteInput } from '../models/WriteInput.js';
import { WriteOutput } from '../models/WriteOutput.js';

@Injectable()
export class WriteTool {
    public constructor(private readonly handler: WriteHandler) {}

    @Tool('write', { title: 'Write a document', annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false } })
    @Description(
        'Create or rewrite one whole markdown document in the knowledge base: one commit, made for the signed-in user. ' +
        'The id is any `.md` path under the knowledge base\'s content root, at any depth; the knowledge base\'s conventions ' +
        'decide paths and frontmatter, so call `conventions` once before writing and follow them. ' +
        'Not for what the code or its own docs already say, not for progress updates, and never for anything personal or ' +
        'secret (a secret is refused). `search` first: rewrite the document that exists rather than starting a second one. ' +
        'Send the whole markdown, frontmatter included; there are no partial edits. ' +
        'Before calling, show the user the full document (or exactly what changes) and get their yes. ' +
        'To create, leave out `version`; a path that already exists is refused. To rewrite, pass the version your change was ' +
        'made to: from `read`, or the `version` your last write of it returned — keep that one for the next edit; there is no ' +
        'need to `read` again. ' +
        'If the document changed meanwhile, the result is an error holding it under `current`: apply your change to ' +
        '`current.content`, show the user the result again (it is not what they approved), and retry with `current.version`. ' +
        'After a timeout or a server error (5xx) the write may have landed: `read` the document before retrying.'
    )
    @RequireRole(KnowledgeBaseRole.Editor)
    @Returns(200, WriteOutput)
    public write(input: WriteInput): Promise<WriteOutput | CallToolResult> {
        return this.handler.execute(input);
    }
}
