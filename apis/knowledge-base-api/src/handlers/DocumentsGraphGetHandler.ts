import { CommonUtils, DefaultsUtil, StringUtils } from '@radoslavirha/utils';
import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { BadRequest } from '@tsed/exceptions';
import { DocumentMapper } from '../mappers/DocumentMapper.js';
import type { DocumentsGraphGetResponse } from '../models/DocumentsGraphGetResponse.js';
import { ConfigService } from '../services/ConfigService.js';
import { KnowledgeBaseAccessService } from '../services/KnowledgeBaseAccessService.js';
import { KnowledgeBaseIdService } from '../services/KnowledgeBaseIdService.js';
import { LinkGraphService } from '../services/LinkGraphService.js';
import { DocumentRepository, type KnowledgeBaseLinkId } from '../storage/postgres/DocumentRepository.js';

const INCLUDES = ['metadata', 'snippet'];

@Injectable()
@Scope(ProviderScope.SINGLETON)
export class DocumentsGraphGetHandler {
    public constructor(
        private readonly access: KnowledgeBaseAccessService,
        private readonly configService: ConfigService,
        private readonly ids: KnowledgeBaseIdService,
        private readonly documents: DocumentRepository,
        private readonly graph: LinkGraphService,
        private readonly mapper: DocumentMapper
    ) {}

    /**
     * The graph holds the documents of the knowledge bases the caller reads (`kb`, or all of them).
     * A served knowledge base the caller may not read is one opaque node, wherever a link meets it.
     */
    public async execute(kb: string | undefined, include: string | undefined): Promise<DocumentsGraphGetResponse> {
        const flags = this.includes(include);
        const scope = (await this.access.serving(kb)).map((candidate) => candidate.id);
        const linkIds = await this.linkIds();
        const readable = new Set(this.access.readable().map((candidate) => candidate.id));
        const hidden = linkIds.map((entry) => entry.kb).filter((id) => !readable.has(id));
        const [nodes, links, hiddenLinks] = await Promise.all([
            this.documents.graphNodes(scope, flags.snippet),
            this.documents.graphLinks(scope, linkIds),
            this.documents.graphLinks(hidden, linkIds)
        ]);

        return this.mapper.graphToResponse(this.graph.build({ nodes, links, hiddenLinks, linkIds, scope, hidden, include: flags }));
    }

    private includes(include: string | undefined): { metadata: boolean; snippet: boolean } {
        const requested = DefaultsUtil.string(include, '').split(',').map((part) => part.trim()).filter((part) => StringUtils.isNotEmpty(part));
        const unknown = requested.filter((part) => !INCLUDES.includes(part));

        if (!CommonUtils.isEmpty(unknown)) {
            throw new BadRequest(`Unknown include: ${unknown.join(', ')}. Use ${INCLUDES.join(' or ')}.`);
        }

        return { metadata: requested.includes('metadata'), snippet: requested.includes('snippet') };
    }

    private async linkIds(): Promise<KnowledgeBaseLinkId[]> {
        const served = await this.ids.served(this.configService.config.knowledgeBases);

        return Promise.all(served.map(async (candidate) => ({ kb: candidate.id, linkId: await this.ids.require(candidate) })));
    }
}
