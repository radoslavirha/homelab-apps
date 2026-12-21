import { CommonUtils } from '@radoslavirha/utils';
import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { NotFound } from '@tsed/exceptions';
import { DocumentsGraphQueryDTO } from '../endpoints/knowledge-base-api/dto/DocumentsGraphQueryDTO.js';
import { KnowledgeBaseApiEndpoint } from '../endpoints/knowledge-base-api/KnowledgeBaseApiEndpoint.js';
import { KnowledgeBaseMapper } from '../mappers/KnowledgeBaseMapper.js';
import type { LinkAuditInput } from '../models/LinkAuditInput.js';
import type { LinkAuditOutput } from '../models/LinkAuditOutput.js';
import { McpEndpointService } from '../services/McpEndpointService.js';
import { UpstreamErrorService } from '../services/UpstreamErrorService.js';

@Injectable()
@Scope(ProviderScope.SINGLETON)
export class LinkAuditHandler {
    public constructor(
        private readonly api: KnowledgeBaseApiEndpoint,
        private readonly mapper: KnowledgeBaseMapper,
        private readonly endpoint: McpEndpointService,
        private readonly errors: UpstreamErrorService
    ) {}

    /** One list out of the link graph of the endpoint's own knowledge base; a caller never names another. */
    public async execute(input: LinkAuditInput): Promise<LinkAuditOutput> {
        try {
            const response = await this.api.graph(CommonUtils.buildModelStrict(DocumentsGraphQueryDTO, { kb: this.endpoint.knowledgeBase() }));

            return this.mapper.toLinkAudit(response, input.kind, input.mode);
        } catch (error) {
            if (this.errors.status(error) === NotFound.STATUS) {
                throw new NotFound('This knowledge base has no link graph to read: it is not indexed yet.');
            }

            throw error;
        }
    }
}
