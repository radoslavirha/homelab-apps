import type { CallToolResult } from '@modelcontextprotocol/server';
import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { KnowledgeBaseApiEndpoint } from '../endpoints/knowledge-base-api/KnowledgeBaseApiEndpoint.js';
import { KnowledgeBaseMapper } from '../mappers/KnowledgeBaseMapper.js';
import type { DeleteInput } from '../models/DeleteInput.js';
import type { DeleteOutput } from '../models/DeleteOutput.js';
import { McpEndpointService } from '../services/McpEndpointService.js';
import { UpstreamErrorService } from '../services/UpstreamErrorService.js';

@Injectable()
@Scope(ProviderScope.SINGLETON)
export class DeleteHandler {
    public constructor(
        private readonly api: KnowledgeBaseApiEndpoint,
        private readonly mapper: KnowledgeBaseMapper,
        private readonly endpoint: McpEndpointService,
        private readonly errors: UpstreamErrorService
    ) {}

    /** Deletes a document at its version, committed for the caller; a refusal carries the document as it is now. */
    public async execute(input: DeleteInput): Promise<DeleteOutput | CallToolResult> {
        try {
            const request = this.mapper.toDocumentDeleteRequest(input, this.endpoint.knowledgeBase());

            return this.mapper.toDelete(await this.api.deleteDocument(request, this.endpoint.username()));
        } catch (error) {
            return this.errors.refusal(error);
        }
    }
}
