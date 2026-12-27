import { CommonUtils } from '@radoslavirha/utils';
import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { NotFound, NotImplemented } from '@tsed/exceptions';
import { DocumentMapper } from '../mappers/DocumentMapper.js';
import type { DocumentsImpactGetResponse } from '../models/DocumentsImpactGetResponse.js';
import { ConfigService } from '../services/ConfigService.js';
import { ImpactService } from '../services/ImpactService.js';
import { IncludeParser } from '../services/IncludeParser.js';
import { KnowledgeBaseAccessService } from '../services/KnowledgeBaseAccessService.js';
import { KnowledgeBaseIdService } from '../services/KnowledgeBaseIdService.js';
import { KnowledgeBaseSettingsService } from '../services/KnowledgeBaseSettingsService.js';
import { DocumentRepository } from '../storage/postgres/DocumentRepository.js';

const INCLUDES = ['metadata'] as const;

@Injectable()
@Scope(ProviderScope.SINGLETON)
export class DocumentsImpactGetHandler {
    public constructor(
        private readonly access: KnowledgeBaseAccessService,
        private readonly configService: ConfigService,
        private readonly settings: KnowledgeBaseSettingsService,
        private readonly ids: KnowledgeBaseIdService,
        private readonly includes: IncludeParser,
        private readonly documents: DocumentRepository,
        private readonly impact: ImpactService,
        private readonly mapper: DocumentMapper
    ) {}

    /**
     * The caller needs to read `kb` only: as for the links of a document, dependencies are followed
     * across every served knowledge base, and one the caller may not read gives ids, no content.
     * Without impact keys nothing is known about dependencies, so that is a 501 and no empty list.
     */
    public async execute(kb: string, ids: readonly string[], include?: string): Promise<DocumentsImpactGetResponse> {
        const flags = this.includes.parse(include, INCLUDES);
        const [knowledgeBase] = await this.access.serving(kb);
        const { impactKeys } = await this.settings.require(knowledgeBase);

        if (CommonUtils.isUndefined(impactKeys)) {
            throw new NotImplemented(`Impact is not configured for knowledge base ${kb}: its kb.yaml has no impact block.`);
        }

        const missing = await this.documents.missing(kb, ids);

        if (!CommonUtils.isEmpty(missing)) {
            throw new NotFound(`Document not found: ${missing.join(', ')}`);
        }

        const linkIds = await this.ids.linkIds(this.configService.config.knowledgeBases);
        const dependents = await this.documents.dependents(kb, ids, linkIds, flags.metadata);
        const readable = new Set(this.access.readable().map((candidate) => candidate.id));

        return this.mapper.impactToResponse(this.impact.rank(kb, ids, dependents), linkIds, readable, flags.metadata);
    }
}
