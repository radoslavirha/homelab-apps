import type { CallToolResult } from '@modelcontextprotocol/server';
import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { KnowledgeBaseMapper } from '../mappers/KnowledgeBaseMapper.js';
import type { DeleteInput } from '../models/DeleteInput.js';
import type { DeleteOutput } from '../models/DeleteOutput.js';
import { DocumentService } from '../services/DocumentService.js';
import { UpstreamErrorService } from '../services/UpstreamErrorService.js';

@Injectable()
@Scope(ProviderScope.SINGLETON)
export class DeleteHandler {
    public constructor(
        private readonly documents: DocumentService,
        private readonly mapper: KnowledgeBaseMapper,
        private readonly errors: UpstreamErrorService
    ) {}

    /** Deletes a document at its version, committed for the caller; a refusal carries the document as it is now. */
    public async execute(input: DeleteInput): Promise<DeleteOutput | CallToolResult> {
        try {
            return this.mapper.toDelete(await this.documents.delete(input));
        } catch (error) {
            return this.errors.refusal(error);
        }
    }
}
