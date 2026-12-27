import { CommonUtils } from '@radoslavirha/utils';
import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { DocumentsImpactQueryDTO } from '../endpoints/knowledge-base-api/dto/DocumentsImpactQueryDTO.js';
import { KnowledgeBaseApiEndpoint } from '../endpoints/knowledge-base-api/KnowledgeBaseApiEndpoint.js';
import { KnowledgeBaseMapper } from '../mappers/KnowledgeBaseMapper.js';
import type { ImpactInput } from '../models/ImpactInput.js';
import type { ImpactOutput } from '../models/ImpactOutput.js';
import { KnowledgeBaseAccessService } from '../services/KnowledgeBaseAccessService.js';
import { McpEndpointService } from '../services/McpEndpointService.js';
import { UpstreamErrorService } from '../services/UpstreamErrorService.js';

@Injectable()
@Scope(ProviderScope.SINGLETON)
export class ImpactHandler {
    public constructor(
        private readonly api: KnowledgeBaseApiEndpoint,
        private readonly mapper: KnowledgeBaseMapper,
        private readonly endpoint: McpEndpointService,
        private readonly access: KnowledgeBaseAccessService,
        private readonly errors: UpstreamErrorService
    ) {}

    /**
     * What depends on documents of the endpoint's knowledge base. The API's refusals reach the caller in its own words:
     * they name the ids it does not hold, and say when the knowledge base does not configure impact.
     */
    public async execute(input: ImpactInput): Promise<ImpactOutput> {
        try {
            const response = await this.api.impact(CommonUtils.buildModelStrict(DocumentsImpactQueryDTO, {
                kb: this.endpoint.knowledgeBase(),
                ids: input.ids,
                include: input.metadata === true ? 'metadata' : undefined
            }));

            return this.mapper.toImpact(response, await this.access.readableLinkIds());
        } catch (error) {
            throw this.errors.explained(error);
        }
    }
}
