import { CommonUtils } from '@radoslavirha/utils';
import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { NotFound } from '@tsed/exceptions';
import { DocumentMapper } from '../mappers/DocumentMapper.js';
import type { DocumentsLinksGetResponse } from '../models/DocumentsLinksGetResponse.js';
import { ConfigService } from '../services/ConfigService.js';
import { KnowledgeBaseAccessService } from '../services/KnowledgeBaseAccessService.js';
import { IncludeParser } from '../services/IncludeParser.js';
import { KnowledgeBaseIdService } from '../services/KnowledgeBaseIdService.js';
import { DocumentRepository } from '../storage/postgres/DocumentRepository.js';

const INCLUDES = ['metadata', 'computed'] as const;

@Injectable()
@Scope(ProviderScope.SINGLETON)
export class DocumentsLinksGetHandler {
    public constructor(
        private readonly access: KnowledgeBaseAccessService,
        private readonly configService: ConfigService,
        private readonly ids: KnowledgeBaseIdService,
        private readonly includes: IncludeParser,
        private readonly documents: DocumentRepository,
        private readonly mapper: DocumentMapper
    ) {}

    /**
     * `include` (`metadata`, `computed`) adds those columns of the documents behind the links.
     * A document in a knowledge base the caller may not read shows no title and no extras.
     * The caller needs to read `kb` only. Links are followed across every served knowledge base,
     * whatever the caller's roles in the others: they name documents, never their content.
     */
    public async execute(id: string, kb: string, include?: string): Promise<DocumentsLinksGetResponse> {
        const flags = this.includes.parse(include, INCLUDES);

        await this.access.serving(kb);

        if (CommonUtils.isEmpty(await this.documents.find([kb], id))) {
            throw new NotFound('Document not found.');
        }

        const linkIds = await this.ids.linkIds(this.configService.config.knowledgeBases);
        const own = linkIds.find((entry) => entry.kb === kb)!;
        const [forward, backlinks] = await Promise.all([
            this.documents.forwardLinks(kb, id, linkIds, flags),
            this.documents.backlinks(kb, id, own.linkId, linkIds.map((entry) => entry.kb), flags)
        ]);

        const readable = new Set(this.access.readable().map((candidate) => candidate.id));

        return this.mapper.linksToResponse(kb, forward, backlinks, linkIds, readable, flags);
    }
}
