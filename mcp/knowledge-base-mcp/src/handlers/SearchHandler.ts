import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { KnowledgeBaseMapper } from '../mappers/KnowledgeBaseMapper.js';
import type { SearchInput } from '../models/SearchInput.js';
import type { SearchOutput } from '../models/SearchOutput.js';
import { SearchService } from '../services/SearchService.js';

@Injectable()
@Scope(ProviderScope.SINGLETON)
export class SearchHandler {
    public constructor(
        private readonly searches: SearchService,
        private readonly mapper: KnowledgeBaseMapper
    ) {}

    /** Searches the endpoint's own knowledge base only, as its `search` config says. */
    public async execute(input: SearchInput): Promise<SearchOutput> {
        const { response, reserved } = await this.searches.search(input.query, input.filter, input.limit);

        return this.mapper.toSearch(response, reserved);
    }
}
