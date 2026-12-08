import { CommonUtils } from '@radoslavirha/utils';
import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { NotFound } from '@tsed/exceptions';
import { DocumentMapper } from '../mappers/DocumentMapper.js';
import type { DocumentsLinksGetResponse } from '../models/DocumentsLinksGetResponse.js';
import { ConfigService } from '../services/ConfigService.js';
import { KnowledgeBaseAccessService } from '../services/KnowledgeBaseAccessService.js';
import { KnowledgeBaseIdService } from '../services/KnowledgeBaseIdService.js';
import { DocumentRepository, type KnowledgeBaseLinkId } from '../storage/postgres/DocumentRepository.js';

@Injectable()
@Scope(ProviderScope.SINGLETON)
export class DocumentsLinksGetHandler {
    public constructor(
        private readonly access: KnowledgeBaseAccessService,
        private readonly configService: ConfigService,
        private readonly ids: KnowledgeBaseIdService,
        private readonly documents: DocumentRepository,
        private readonly mapper: DocumentMapper
    ) {}

    /**
     * The caller needs to read `kb` only. Links are followed across every served knowledge base,
     * whatever the caller's roles in the others: they name documents, never their content.
     */
    public async execute(id: string, kb: string): Promise<DocumentsLinksGetResponse> {
        await this.access.serving(kb);

        if (CommonUtils.isEmpty(await this.documents.find([kb], id))) {
            throw new NotFound('Document not found.');
        }

        const linkIds = await this.linkIds();
        const own = linkIds.find((entry) => entry.kb === kb)!;
        const [forward, backlinks] = await Promise.all([
            this.documents.forwardLinks(kb, id, linkIds),
            this.documents.backlinks(kb, id, own.linkId, linkIds.map((entry) => entry.kb))
        ]);

        return this.mapper.linksToResponse(kb, forward, backlinks, linkIds);
    }

    private async linkIds(): Promise<KnowledgeBaseLinkId[]> {
        const served = await this.ids.served(this.configService.config.knowledgeBases);

        return Promise.all(served.map(async (candidate) => ({ kb: candidate.id, linkId: await this.ids.require(candidate) })));
    }
}
