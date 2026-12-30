import { CommonUtils } from '@radoslavirha/utils';
import { ProviderScope, Scope, Service } from '@tsed/di';
import { NotFound } from '@tsed/exceptions';
import { DocumentLinksQueryDTO } from '../endpoints/knowledge-base-api/dto/DocumentLinksQueryDTO.js';
import type { DocumentLinksResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentLinksResponseDTO.js';
import { DocumentsGraphQueryDTO } from '../endpoints/knowledge-base-api/dto/DocumentsGraphQueryDTO.js';
import type { DocumentsGraphResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentsGraphResponseDTO.js';
import { KnowledgeBaseApiEndpoint } from '../endpoints/knowledge-base-api/KnowledgeBaseApiEndpoint.js';
import { McpEndpointService } from './McpEndpointService.js';
import { UpstreamErrorService } from './UpstreamErrorService.js';

/** Asks the API how documents of the endpoint's knowledge base link to each other. */
@Service()
@Scope(ProviderScope.SINGLETON)
export class LinkService {
    public constructor(
        private readonly api: KnowledgeBaseApiEndpoint,
        private readonly endpoint: McpEndpointService,
        private readonly errors: UpstreamErrorService
    ) {}

    /** The links of one document. A missing id says where ids come from, as for `read`. */
    public async links(id: string, withMetadata: boolean): Promise<DocumentLinksResponseDTO> {
        try {
            return await this.api.links(CommonUtils.buildModelStrict(DocumentLinksQueryDTO, { id, kb: this.endpoint.knowledgeBase(), include: withMetadata ? 'metadata,computed' : undefined }));
        } catch (error) {
            if (this.errors.status(error) === NotFound.STATUS) {
                throw new NotFound(`No document "${id}" in this knowledge base. Take the id from a search hit.`);
            }

            throw error;
        }
    }

    /** The link graph of the endpoint's own knowledge base; a caller never names another. */
    public async graph(): Promise<DocumentsGraphResponseDTO> {
        try {
            return await this.api.graph(CommonUtils.buildModelStrict(DocumentsGraphQueryDTO, { kb: this.endpoint.knowledgeBase() }));
        } catch (error) {
            if (this.errors.status(error) === NotFound.STATUS) {
                throw new NotFound('This knowledge base has no link graph to read: it is not indexed yet.');
            }

            throw error;
        }
    }
}
