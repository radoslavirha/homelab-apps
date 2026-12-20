import { CommonUtils } from '@radoslavirha/utils';
import { ProviderScope, Scope, Service } from '@tsed/di';
import type { Facet } from '../models/Facet.js';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import { FacetMapper } from '../mappers/FacetMapper.js';
import type { FacetValueDTO } from '../storage/postgres/dto/FacetValueDTO.js';
import { DocumentRepository } from '../storage/postgres/DocumentRepository.js';
import { ConfigService } from './ConfigService.js';

/**
 * The keys of the `metadata` and `computed` fields the documents of some knowledge bases carry,
 * and the values each takes. A key with more distinct values than `facets.maxDistinctValues`
 * (an id, a date) is listed with its count only.
 */
@Service()
@Scope(ProviderScope.SINGLETON)
export class FacetService {
    public constructor(
        private readonly documents: DocumentRepository,
        private readonly mapper: FacetMapper,
        private readonly configService: ConfigService
    ) {}

    /** `knowledgeBases` are already narrowed to what the caller may read. */
    public async facets(knowledgeBases: readonly KnowledgeBaseConfig[]): Promise<Facet[]> {
        const rows = await this.documents.facets(knowledgeBases.map((kb) => kb.id));
        const { maxDistinctValues } = this.configService.config.facets;
        const groups = new Map<string, FacetValueDTO[]>();

        // The rows come ordered by source and key, so a Map keeps the facets in that order.
        for (const row of rows) {
            const id = JSON.stringify([row.source, row.key]);
            const group = groups.get(id);

            if (CommonUtils.isUndefined(group)) {
                groups.set(id, [row]);
            } else {
                group.push(row);
            }
        }

        return [...groups.values()].map((group) =>
            this.mapper.toModel(group[0].source, group[0].key, group.length, group.length > maxDistinctValues ? null : group));
    }
}
