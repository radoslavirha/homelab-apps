import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { KnowledgeBaseMapper } from '../mappers/KnowledgeBaseMapper.js';
import type { ReadInput } from '../models/ReadInput.js';
import type { ReadOutput } from '../models/ReadOutput.js';
import { DocumentService } from '../services/DocumentService.js';

@Injectable()
@Scope(ProviderScope.SINGLETON)
export class ReadHandler {
    public constructor(
        private readonly documents: DocumentService,
        private readonly mapper: KnowledgeBaseMapper
    ) {}

    /** One whole document of the endpoint's knowledge base. */
    public async execute(input: ReadInput): Promise<ReadOutput> {
        return this.mapper.toRead(await this.documents.read(input.id));
    }
}
