import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { KnowledgeBaseMapper } from '../mappers/KnowledgeBaseMapper.js';
import type { ImpactInput } from '../models/ImpactInput.js';
import type { ImpactOutput } from '../models/ImpactOutput.js';
import { ImpactService } from '../services/ImpactService.js';
import { KnowledgeBaseAccessService } from '../services/KnowledgeBaseAccessService.js';

@Injectable()
@Scope(ProviderScope.SINGLETON)
export class ImpactHandler {
    public constructor(
        private readonly impact: ImpactService,
        private readonly mapper: KnowledgeBaseMapper,
        private readonly access: KnowledgeBaseAccessService
    ) {}

    /** What depends on documents of the endpoint's knowledge base, as far as the caller may see it. */
    public async execute(input: ImpactInput): Promise<ImpactOutput> {
        const response = await this.impact.dependents(input.ids, input.metadata === true);

        return this.mapper.toImpact(response, await this.access.readableLinkIds());
    }
}
