import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { KnowledgeBaseMapper } from '../mappers/KnowledgeBaseMapper.js';
import type { ConventionsOutput } from '../models/ConventionsOutput.js';
import { ConventionsService } from '../services/ConventionsService.js';

@Injectable()
@Scope(ProviderScope.SINGLETON)
export class ConventionsHandler {
    public constructor(
        private readonly conventions: ConventionsService,
        private readonly mapper: KnowledgeBaseMapper
    ) {}

    /** The endpoint's knowledge base's conventions, read live by the API from its source. */
    public async execute(): Promise<ConventionsOutput> {
        return this.mapper.toConventions(await this.conventions.conventions());
    }
}
