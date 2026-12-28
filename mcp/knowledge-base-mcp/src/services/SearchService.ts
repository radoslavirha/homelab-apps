import { CommonUtils, DefaultsUtil, StringUtils } from '@radoslavirha/utils';
import { ProviderScope, Scope, Service } from '@tsed/di';
import { BadRequest } from '@tsed/exceptions';
import { SearchQueryDTO } from '../endpoints/knowledge-base-api/dto/SearchQueryDTO.js';
import type { SearchResponseDTO } from '../endpoints/knowledge-base-api/dto/SearchResponseDTO.js';
import type { SearchResultDTO } from '../endpoints/knowledge-base-api/dto/SearchResultDTO.js';
import { KnowledgeBaseApiEndpoint } from '../endpoints/knowledge-base-api/KnowledgeBaseApiEndpoint.js';
import { RESERVED_SECTIONS_PER_PLACE } from '../models/config/McpSearchConfig.js';
import { McpEndpointService } from './McpEndpointService.js';
import { UpstreamErrorService } from './UpstreamErrorService.js';

/** What a search found. `reserved` is undefined when it was not looked for, and empty when there is none beyond the hits. */
export interface SearchResults {
    readonly response: SearchResponseDTO;
    readonly reserved?: SearchResultDTO[];
}

/** Searches the endpoint's knowledge base the way the endpoint's `search` config says. */
@Service()
@Scope(ProviderScope.SINGLETON)
export class SearchService {
    public constructor(
        private readonly api: KnowledgeBaseApiEndpoint,
        private readonly endpoint: McpEndpointService,
        private readonly errors: UpstreamErrorService
    ) {}

    /**
     * The best sections, and the documents for the endpoint's reserved places when it has any. A caller's own
     * `filter` says what it wants to see, so nothing is added to it.
     *
     * The caller's `limit` (else `defaultLimit`) is lowered to `maxLimit` and counts the sections only. When the
     * search for the reserved places fails, all of it fails: without them the answer would read as "there are none".
     */
    public async search(query: string, filter?: string, limit?: number): Promise<SearchResults> {
        const { defaultLimit, maxLimit, reserved } = this.endpoint.searchConfig();
        const sections = this.query(query, Math.min(DefaultsUtil.number(limit, defaultLimit), maxLimit), filter);

        try {
            if (CommonUtils.isUndefined(reserved) || StringUtils.isNotEmpty(filter)) {
                return { response: await this.api.search(sections) };
            }

            const [response, candidates] = await Promise.all([
                this.api.search(sections),
                this.api.search(this.query(query, reserved.limit * RESERVED_SECTIONS_PER_PLACE, reserved.filter))
            ]);

            return { response, reserved: SearchService.documentsBeside(response.results, candidates.results).slice(0, reserved.limit) };
        } catch (error) {
            // http-provider reports the API's 400 as a bad gateway; the agent's input is what was wrong.
            if (this.errors.status(error) === BadRequest.STATUS) {
                throw new BadRequest('The search was rejected: check `filter` (`key:value` pairs separated by commas; `conventions` says which keys there are) and `query`.');
            }

            throw error;
        }
    }

    /**
     * One request to the API. Without `kb` it would search every knowledge base this server may read. The model and
     * the weights are always the endpoint's; the weights are sent even at their defaults, so the API's own config
     * never decides.
     */
    private query(query: string, limit: number, filter?: string): SearchQueryDTO {
        const { model, weights } = this.endpoint.searchConfig();

        return CommonUtils.buildModelStrict(SearchQueryDTO, {
            q: query,
            kb: this.endpoint.knowledgeBase(),
            filter,
            limit,
            model,
            fullTextWeight: weights.fullText,
            vectorWeight: weights.vector
        });
    }

    /** The best section of each document in `candidates` (best first) that has none in `hits`. */
    private static documentsBeside(hits: SearchResultDTO[], candidates: SearchResultDTO[]): SearchResultDTO[] {
        const shown = new Set(hits.map(({ externalId }) => externalId));
        const documents = new Map<string, SearchResultDTO>();

        for (const candidate of candidates) {
            if (!shown.has(candidate.externalId) && !documents.has(candidate.externalId)) {
                documents.set(candidate.externalId, candidate);
            }
        }

        return [...documents.values()];
    }
}
