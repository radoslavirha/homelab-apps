import { CommonUtils } from '@radoslavirha/utils';
import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { NotFound } from '@tsed/exceptions';
import { DocumentLinksQueryDTO } from '../endpoints/knowledge-base-api/dto/DocumentLinksQueryDTO.js';
import { KnowledgeBaseApiEndpoint } from '../endpoints/knowledge-base-api/KnowledgeBaseApiEndpoint.js';
import { KnowledgeBaseMapper } from '../mappers/KnowledgeBaseMapper.js';
import type { LinksInput } from '../models/LinksInput.js';
import type { LinksOutput } from '../models/LinksOutput.js';
import { KnowledgeBaseAccessService } from '../services/KnowledgeBaseAccessService.js';
import { McpEndpointService } from '../services/McpEndpointService.js';
import { UpstreamErrorService } from '../services/UpstreamErrorService.js';

@Injectable()
@Scope(ProviderScope.SINGLETON)
export class LinksHandler {
    public constructor(
        private readonly api: KnowledgeBaseApiEndpoint,
        private readonly mapper: KnowledgeBaseMapper,
        private readonly endpoint: McpEndpointService,
        private readonly access: KnowledgeBaseAccessService,
        private readonly errors: UpstreamErrorService
    ) {}

    /** The links of one document of the endpoint's knowledge base. A missing id says where ids come from, as for `read`. */
    public async execute(input: LinksInput): Promise<LinksOutput> {
        try {
            const response = await this.api.links(CommonUtils.buildModelStrict(DocumentLinksQueryDTO, { id: input.id, kb: this.endpoint.knowledgeBase(), include: input.metadata === true ? 'metadata,computed' : undefined }));

            return this.mapper.toLinks(response, await this.access.readableLinkIds());
        } catch (error) {
            if (this.errors.status(error) === NotFound.STATUS) {
                throw new NotFound(`No document "${input.id}" in this knowledge base. Take the id from a search hit.`);
            }

            throw error;
        }
    }
}
