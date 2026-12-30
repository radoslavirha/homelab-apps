import { CommonUtils } from '@radoslavirha/utils';
import { ProviderScope, Scope, Service } from '@tsed/di';
import { ConventionsQueryDTO } from '../endpoints/knowledge-base-api/dto/ConventionsQueryDTO.js';
import type { ConventionsResponseDTO } from '../endpoints/knowledge-base-api/dto/ConventionsResponseDTO.js';
import { KnowledgeBaseApiEndpoint } from '../endpoints/knowledge-base-api/KnowledgeBaseApiEndpoint.js';
import { McpEndpointService } from './McpEndpointService.js';

/** Asks the API for the conventions of the endpoint's knowledge base. */
@Service()
@Scope(ProviderScope.SINGLETON)
export class ConventionsService {
    public constructor(
        private readonly api: KnowledgeBaseApiEndpoint,
        private readonly endpoint: McpEndpointService
    ) {}

    /** The conventions, read live by the API from its source. */
    public async conventions(): Promise<ConventionsResponseDTO> {
        return this.api.conventions(CommonUtils.buildModelStrict(ConventionsQueryDTO, { kb: this.endpoint.knowledgeBase() }));
    }
}
