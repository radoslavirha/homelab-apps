import { CommonUtils, DefaultsUtil, StringUtils } from '@radoslavirha/utils';
import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { BadRequest, NotFound } from '@tsed/exceptions';
import { DocumentMapper } from '../mappers/DocumentMapper.js';
import type { DocumentsGraphGetResponse } from '../models/DocumentsGraphGetResponse.js';
import { ConfigService } from '../services/ConfigService.js';
import { KnowledgeBaseAccessService } from '../services/KnowledgeBaseAccessService.js';
import { KnowledgeBaseIdService } from '../services/KnowledgeBaseIdService.js';
import { GraphFilterParser } from '../services/GraphFilterParser.js';
import { LinkGraphService, type LinkGraphInput } from '../services/LinkGraphService.js';
import type { GraphFilterGroup } from '../models/GraphFilterGroup.js';
import type { DocumentGraphNodeDTO } from '../storage/postgres/dto/DocumentGraphNodeDTO.js';
import { DocumentRepository, type KnowledgeBaseLinkId } from '../storage/postgres/DocumentRepository.js';

const INCLUDES = ['metadata', 'computed', 'external'];
const DEFAULT_DEPTH = 2;

@Injectable()
@Scope(ProviderScope.SINGLETON)
export class DocumentsGraphGetHandler {
    public constructor(
        private readonly access: KnowledgeBaseAccessService,
        private readonly configService: ConfigService,
        private readonly ids: KnowledgeBaseIdService,
        private readonly documents: DocumentRepository,
        private readonly filters: GraphFilterParser,
        private readonly graph: LinkGraphService,
        private readonly mapper: DocumentMapper
    ) {}

    /**
     * The graph holds the documents of the knowledge bases the caller reads (`kb`, or all of them).
     * A served knowledge base the caller may not read is one opaque node, wherever a link meets it.
     * With `around` (a node id) only the documents within `depth` links of it, both ways, across
     * the readable knowledge bases; 404 when that document is not readable or not indexed. The walk
     * never goes through a URL, and `around` cannot be one. With `filter` (`<source>.<key>:<value>`) only
     * the documents that match stay, `around` itself always; a link to one that does not is dropped,
     * and so are the stubs of the documents that went. 400 for a malformed filter.
     */
    public async execute(kb: string | undefined, include: string | undefined, around?: string, depth?: number, filter?: string | readonly string[]): Promise<DocumentsGraphGetResponse> {
        const flags = this.includes(include);
        const groups = this.filters.parse(filter);
        const scope = (await this.access.serving(kb)).map((candidate) => candidate.id);
        const linkIds = await this.ids.linkIds(this.configService.config.knowledgeBases);
        const readable = new Set(this.access.readable().map((candidate) => candidate.id));
        const hidden = linkIds.map((entry) => entry.kb).filter((id) => !readable.has(id));
        const [nodes, links, hiddenLinks] = await Promise.all([
            CommonUtils.isUndefined(around)
                ? this.documents.graphNodes(scope, groups)
                : this.neighbourhood(around, DefaultsUtil.number(depth, DEFAULT_DEPTH), scope, linkIds, groups),
            this.documents.graphLinks(scope, linkIds),
            this.documents.graphLinks(hidden, linkIds)
        ]);

        return this.mapper.graphToResponse(this.graph.build({ nodes, links, hiddenLinks, linkIds, scope, hidden, include: flags }));
    }

    private async neighbourhood(
        around: string,
        depth: number,
        scope: readonly string[],
        linkIds: readonly KnowledgeBaseLinkId[],
        groups: readonly GraphFilterGroup[]
    ): Promise<DocumentGraphNodeDTO[]> {
        const candidates = linkIds.filter((entry) => scope.includes(entry.kb) && around.startsWith(`kb:${entry.linkId}/`));

        for (const candidate of candidates) {
            const externalId = around.slice(`kb:${candidate.linkId}/`.length);
            const nodes = await this.documents.graphNeighbourhood(scope, { kb: candidate.kb, externalId }, depth, linkIds, groups);

            if (!CommonUtils.isEmpty(nodes)) {
                return nodes;
            }
        }

        throw new NotFound(`No readable document ${around}`);
    }

    private includes(include: string | undefined): LinkGraphInput['include'] {
        const requested = DefaultsUtil.string(include, '').split(',').map((part) => part.trim()).filter((part) => StringUtils.isNotEmpty(part));
        const unknown = requested.filter((part) => !INCLUDES.includes(part));

        if (!CommonUtils.isEmpty(unknown)) {
            throw new BadRequest(`Unknown include: ${unknown.join(', ')}. Use ${INCLUDES.join(' or ')}.`);
        }

        return { metadata: requested.includes('metadata'), computed: requested.includes('computed'), external: requested.includes('external') };
    }
}
