import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { FacetMapper } from '../mappers/FacetMapper.js';
import type { DocumentsFacetsGetResponse } from '../models/DocumentsFacetsGetResponse.js';
import { FacetService } from '../services/FacetService.js';
import { KnowledgeBaseAccessService } from '../services/KnowledgeBaseAccessService.js';

@Injectable()
@Scope(ProviderScope.SINGLETON)
export class DocumentsFacetsGetHandler {
    public constructor(
        private readonly access: KnowledgeBaseAccessService,
        private readonly facets: FacetService,
        private readonly mapper: FacetMapper
    ) {}

    /** The facets of the documents in the knowledge bases the caller reads (`kb`, or all of them): the scope of the graph. */
    public async execute(kb: string | undefined): Promise<DocumentsFacetsGetResponse> {
        const scope = await this.access.serving(kb);

        return this.mapper.toResponse(await this.facets.facets(scope));
    }
}
