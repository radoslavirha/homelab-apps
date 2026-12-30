import { CommonUtils } from '@radoslavirha/utils';
import { ProviderScope, Scope, Service } from '@tsed/di';
import { BadRequest, NotFound } from '@tsed/exceptions';
import type { DocumentDeleteResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentDeleteResponseDTO.js';
import { DocumentListQueryDTO } from '../endpoints/knowledge-base-api/dto/DocumentListQueryDTO.js';
import type { DocumentListResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentListResponseDTO.js';
import { DocumentQueryDTO } from '../endpoints/knowledge-base-api/dto/DocumentQueryDTO.js';
import type { DocumentResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentResponseDTO.js';
import type { DocumentWriteResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentWriteResponseDTO.js';
import { KnowledgeBaseApiEndpoint } from '../endpoints/knowledge-base-api/KnowledgeBaseApiEndpoint.js';
import { KnowledgeBaseMapper } from '../mappers/KnowledgeBaseMapper.js';
import type { DeleteInput } from '../models/DeleteInput.js';
import type { ListInput } from '../models/ListInput.js';
import type { WriteInput } from '../models/WriteInput.js';
import { McpEndpointService } from './McpEndpointService.js';
import { UpstreamErrorService } from './UpstreamErrorService.js';

/** Reads, lists, writes and deletes documents of the endpoint's knowledge base through the API. */
@Service()
@Scope(ProviderScope.SINGLETON)
export class DocumentService {
    public constructor(
        private readonly api: KnowledgeBaseApiEndpoint,
        private readonly mapper: KnowledgeBaseMapper,
        private readonly endpoint: McpEndpointService,
        private readonly errors: UpstreamErrorService
    ) {}

    /**
     * One whole document. A missing id is the one failure worth its own message: http-provider
     * reports every upstream error as "responded with <status>", which does not tell an agent
     * that ids come from `search`.
     */
    public async read(id: string): Promise<DocumentResponseDTO> {
        try {
            return await this.api.document(CommonUtils.buildModelStrict(DocumentQueryDTO, { id, kb: this.endpoint.knowledgeBase() }));
        } catch (error) {
            if (this.errors.status(error) === NotFound.STATUS) {
                throw new NotFound(`No document "${id}" in this knowledge base. Take the id from a search hit.`);
            }

            throw error;
        }
    }

    /** One page of the knowledge base; without `kb` the API would list every one the client may read. */
    public async list(input: ListInput): Promise<DocumentListResponseDTO> {
        try {
            return await this.api.list(CommonUtils.buildModelStrict(DocumentListQueryDTO, {
                kb: this.endpoint.knowledgeBase(),
                filter: input.filter,
                prefix: input.prefix,
                cursor: input.cursor,
                limit: input.limit
            }));
        } catch (error) {
            // http-provider reports the API's 400 as a bad gateway; the agent's input is what was wrong.
            if (this.errors.status(error) === BadRequest.STATUS) {
                throw new BadRequest('The listing was rejected: check `filter` (`key:value` pairs separated by commas, e.g. `type:spec,status:draft`) and pass `cursor` exactly as `nextCursor` returned it.');
            }

            throw error;
        }
    }

    /** Creates or rewrites a whole document, committed for the caller. A failure is thrown as the API answered it. */
    public async write(input: WriteInput): Promise<DocumentWriteResponseDTO> {
        const request = this.mapper.toDocumentWriteRequest(input, this.endpoint.knowledgeBase());

        return this.api.writeDocument(request, this.endpoint.username());
    }

    /** Deletes a document at its version, committed for the caller. A failure is thrown as the API answered it. */
    public async delete(input: DeleteInput): Promise<DocumentDeleteResponseDTO> {
        const request = this.mapper.toDocumentDeleteRequest(input, this.endpoint.knowledgeBase());

        return this.api.deleteDocument(request, this.endpoint.username());
    }
}
