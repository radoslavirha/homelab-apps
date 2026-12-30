import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { KnowledgeBaseMapper } from '../mappers/KnowledgeBaseMapper.js';
import type { ListInput } from '../models/ListInput.js';
import type { ListOutput } from '../models/ListOutput.js';
import { DocumentService } from '../services/DocumentService.js';

@Injectable()
@Scope(ProviderScope.SINGLETON)
export class ListHandler {
    public constructor(
        private readonly documents: DocumentService,
        private readonly mapper: KnowledgeBaseMapper
    ) {}

    /** One page of the endpoint's own knowledge base. */
    public async execute(input: ListInput): Promise<ListOutput> {
        return this.mapper.toList(await this.documents.list(input), input.metadata === true);
    }
}
