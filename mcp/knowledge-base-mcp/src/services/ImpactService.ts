import { CommonUtils } from '@radoslavirha/utils';
import { ProviderScope, Scope, Service } from '@tsed/di';
import { DocumentsImpactQueryDTO } from '../endpoints/knowledge-base-api/dto/DocumentsImpactQueryDTO.js';
import type { DocumentsImpactResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentsImpactResponseDTO.js';
import { KnowledgeBaseApiEndpoint } from '../endpoints/knowledge-base-api/KnowledgeBaseApiEndpoint.js';
import { McpEndpointService } from './McpEndpointService.js';
import { UpstreamErrorService } from './UpstreamErrorService.js';

/** Asks the API what depends on documents of the endpoint's knowledge base. */
@Service()
@Scope(ProviderScope.SINGLETON)
export class ImpactService {
    public constructor(
        private readonly api: KnowledgeBaseApiEndpoint,
        private readonly endpoint: McpEndpointService,
        private readonly errors: UpstreamErrorService
    ) {}

    /**
     * Every document that depends on one of `ids`, as the API answers this server, which reads every knowledge base.
     * The API's refusals keep its own words: they name the ids it does not hold, and say when the knowledge base does
     * not configure impact.
     */
    public async dependents(ids: string[], withMetadata: boolean): Promise<DocumentsImpactResponseDTO> {
        try {
            return await this.api.impact(CommonUtils.buildModelStrict(DocumentsImpactQueryDTO, {
                kb: this.endpoint.knowledgeBase(),
                ids,
                include: withMetadata ? 'metadata' : undefined
            }));
        } catch (error) {
            throw this.errors.explained(error);
        }
    }
}
