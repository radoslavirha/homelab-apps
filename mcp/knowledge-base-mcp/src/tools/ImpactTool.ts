import { Injectable } from '@tsed/di';
import { Tool } from '@tsed/platform-mcp';
import { Description, Returns } from '@tsed/schema';
import { RequireRole } from '../auth/RequireRole.js';
import { ImpactHandler } from '../handlers/ImpactHandler.js';
import { KnowledgeBaseRole } from '../models/config/KnowledgeBaseRole.enum.js';
import { ImpactInput } from '../models/ImpactInput.js';
import { ImpactOutput } from '../models/ImpactOutput.js';

@Injectable()
export class ImpactTool {
    public constructor(private readonly handler: ImpactHandler) {}

    @Tool('impact', { title: 'Impact of a change', annotations: { readOnlyHint: true, openWorldHint: false } })
    @Description(
        'Every document that depends on the ones you plan to change, directly or through others: what else to check before you change them. ' +
        'Takes the `ids` of `search` hits or `list` entries and returns `dependents`, nearest first, from any knowledge base, each with its `distance` and `via`, the documents it declares a dependency on. ' +
        'It follows only the dependencies that documents declare in their frontmatter, never a mention in the text: `links` shows those. ' +
        'An empty list means that nothing declares a dependency on them, not that nothing is affected. ' +
        'Unpublished documents are not seen: what is only on a branch or on someone\'s computer is neither found nor listed. ' +
        'An error that impact is not configured means that this knowledge base does not record dependencies: what depends on these documents is then unknown. ' +
        '`title` and `metadata` are null for a document in a knowledge base you cannot read; `read` reaches only the documents of this one.'
    )
    @RequireRole(KnowledgeBaseRole.Reader)
    @Returns(200, ImpactOutput)
    public impact(input: ImpactInput): Promise<ImpactOutput> {
        return this.handler.execute(input);
    }
}
