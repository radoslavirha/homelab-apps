import type { CallToolResult } from '@modelcontextprotocol/server';
import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { KnowledgeBaseMapper } from '../mappers/KnowledgeBaseMapper.js';
import type { WriteInput } from '../models/WriteInput.js';
import type { WriteOutput } from '../models/WriteOutput.js';
import { DocumentService } from '../services/DocumentService.js';
import { UpstreamErrorService } from '../services/UpstreamErrorService.js';

@Injectable()
@Scope(ProviderScope.SINGLETON)
export class WriteHandler {
    public constructor(
        private readonly documents: DocumentService,
        private readonly mapper: KnowledgeBaseMapper,
        private readonly errors: UpstreamErrorService
    ) {}

    /** Creates or rewrites a whole document, committed for the caller; a refusal carries the document as it is now. */
    public async execute(input: WriteInput): Promise<WriteOutput | CallToolResult> {
        try {
            return this.mapper.toWrite(await this.documents.write(input));
        } catch (error) {
            return this.errors.refusal(error);
        }
    }
}
