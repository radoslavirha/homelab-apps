import { CommonUtils } from '@radoslavirha/utils';
import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { BadRequest } from '@tsed/exceptions';
import { DocumentListQueryDTO } from '../endpoints/knowledge-base-api/dto/DocumentListQueryDTO.js';
import { KnowledgeBaseApiEndpoint } from '../endpoints/knowledge-base-api/KnowledgeBaseApiEndpoint.js';
import { KnowledgeBaseMapper } from '../mappers/KnowledgeBaseMapper.js';
import type { ListInput } from '../models/ListInput.js';
import type { ListOutput } from '../models/ListOutput.js';
import { McpEndpointService } from '../services/McpEndpointService.js';
import { UpstreamErrorService } from '../services/UpstreamErrorService.js';

@Injectable()
@Scope(ProviderScope.SINGLETON)
export class ListHandler {
    public constructor(
        private readonly api: KnowledgeBaseApiEndpoint,
        private readonly mapper: KnowledgeBaseMapper,
        private readonly endpoint: McpEndpointService,
        private readonly errors: UpstreamErrorService
    ) {}

    /** One page of the endpoint's own knowledge base; without `kb` the API would list every one the client may read. */
    public async execute(input: ListInput): Promise<ListOutput> {
        try {
            return this.mapper.toList(await this.api.list(CommonUtils.buildModelStrict(DocumentListQueryDTO, {
                kb: this.endpoint.knowledgeBase(),
                filter: input.filter,
                prefix: input.prefix,
                cursor: input.cursor,
                limit: input.limit
            })), input.metadata === true);
        } catch (error) {
            // http-provider reports the API's 400 as a bad gateway; the agent's input is what was wrong.
            if (this.errors.status(error) === BadRequest.STATUS) {
                throw new BadRequest('The listing was rejected: check `filter` (`key:value` pairs separated by commas, e.g. `type:spec,status:draft`) and pass `cursor` exactly as `nextCursor` returned it.');
            }

            throw error;
        }
    }
}
