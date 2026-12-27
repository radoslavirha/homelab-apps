import { CommonUtils, MappingUtils, ObjectUtils } from '@radoslavirha/utils';
import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { DocumentBacklink } from '../models/DocumentBacklink.js';
import { DocumentDependent } from '../models/DocumentDependent.js';
import { type DeadLinkReason, DocumentForwardLink } from '../models/DocumentForwardLink.js';
import { DocumentListItem } from '../models/DocumentListItem.js';
import { DocumentReference } from '../models/DocumentReference.js';
import { DocumentsGetResponse } from '../models/DocumentsGetResponse.js';
import { DocumentsGraphGetResponse } from '../models/DocumentsGraphGetResponse.js';
import { DocumentsImpactGetResponse } from '../models/DocumentsImpactGetResponse.js';
import { DocumentsLinksGetResponse } from '../models/DocumentsLinksGetResponse.js';
import { DocumentsListGetResponse } from '../models/DocumentsListGetResponse.js';
import { GraphHub } from '../models/GraphHub.js';
import { GraphLink } from '../models/GraphLink.js';
import { GraphNode } from '../models/GraphNode.js';
import type { RankedDependent } from '../services/ImpactService.js';
import type { LinkEdge } from '../services/LinkExtractorService.js';
import type { LinkGraph } from '../services/LinkGraphService.js';
import type { SourceDocument } from '../sources/SourceDocument.js';
import type { DocumentBacklinkDTO } from '../storage/postgres/dto/DocumentBacklinkDTO.js';
import type { DocumentForwardLinkDTO } from '../storage/postgres/dto/DocumentForwardLinkDTO.js';
import { DocumentDTO } from '../storage/postgres/dto/DocumentDTO.js';
import { DocumentLinkDTO } from '../storage/postgres/dto/DocumentLinkDTO.js';
import type { DocumentListItemDTO } from '../storage/postgres/dto/DocumentListItemDTO.js';
import type { DocumentReferenceDTO } from '../storage/postgres/dto/DocumentReferenceDTO.js';
import type { KnowledgeBaseLinkId, LinkInclude } from '../storage/postgres/DocumentRepository.js';

/**
 * A document between its three shapes: as a source reports it, as it is stored, and as
 * `GET /documents` returns it — a stored listing row as `GET /documents/list` returns it, and
 * the links extracted from a document as they are stored and as `GET /documents/links` returns them,
 * the link graph as `GET /documents/graph` returns it, and the dependents of documents as
 * `GET /documents/impact` returns them.
 * Read-only towards the API — nothing maps a response back into storage, because no endpoint
 * writes documents.
 */
@Injectable()
@Scope(ProviderScope.SINGLETON)
export class DocumentMapper extends MappingUtils {
    public sourceToStorage(kb: string, document: SourceDocument): DocumentDTO {
        return CommonUtils.buildModelStrict(DocumentDTO, {
            kb,
            externalId: document.externalId,
            title: document.title,
            date: document.date,
            url: document.url,
            content: document.content,
            version: document.version,
            metadata: ObjectUtils.cloneDeep(document.metadata),
            computed: ObjectUtils.cloneDeep(document.computed)
        });
    }

    /** An external link's URL goes into `url` as well as `target`. */
    public linksToStorage(edges: readonly LinkEdge[]): DocumentLinkDTO[] {
        return edges.map((edge) => CommonUtils.buildModelStrict(DocumentLinkDTO, {
            targetKb: edge.targetKb,
            target: edge.target,
            url: edge.state === 'external' ? edge.target : null,
            anchor: edge.anchor,
            origin: edge.origin,
            state: edge.state,
            dependency: edge.dependency
        }));
    }

    public storageToResponse(document: DocumentDTO): DocumentsGetResponse {
        return CommonUtils.buildModelStrict(DocumentsGetResponse, {
            kb: document.kb,
            externalId: document.externalId,
            title: document.title,
            date: document.date,
            url: document.url,
            version: document.version,
            metadata: document.metadata,
            computed: document.computed,
            content: document.content
        });
    }

    public storageToListResponse(documents: readonly DocumentListItemDTO[], nextCursor: string | null): DocumentsListGetResponse {
        return CommonUtils.buildModelStrict(DocumentsListGetResponse, {
            documents: documents.map((document) => this.storageToListItem(document)),
            nextCursor
        });
    }

    /** `kb` is the document's own knowledge base; `linkIds` those of every served one, it included. */
    public linksToResponse(
        kb: string,
        forward: readonly DocumentForwardLinkDTO[],
        backlinks: readonly DocumentBacklinkDTO[],
        linkIds: readonly KnowledgeBaseLinkId[],
        readable: ReadonlySet<string>,
        include: LinkInclude
    ): DocumentsLinksGetResponse {
        const byKb = new Map(linkIds.map((entry) => [entry.kb, entry.linkId]));
        const byLinkId = new Map(linkIds.map((entry) => [entry.linkId, entry.kb]));
        const known = new Set(byKb.values());
        const shows = (linkKb: string | null): boolean => CommonUtils.notNull(linkKb) && readable.has(byLinkId.get(linkKb) ?? '');

        return CommonUtils.buildModelStrict(DocumentsLinksGetResponse, {
            forward: forward.map((link) => this.storageToForwardLink(link, byKb.get(kb)!, known, shows, include)),
            backlinks: backlinks.map((link) => CommonUtils.buildModelStrict(DocumentBacklink, {
                kb: byKb.get(link.kb)!,
                id: link.externalId,
                anchor: link.anchor,
                origin: link.origin,
                ...this.linkedDocument(link, readable.has(link.kb), include)
            }))
        });
    }

    public graphToResponse(graph: LinkGraph): DocumentsGraphGetResponse {
        return CommonUtils.buildModelStrict(DocumentsGraphGetResponse, {
            nodes: graph.nodes.map((node) => CommonUtils.buildModelStrict(GraphNode, { ...node })),
            links: graph.links.map((link) => CommonUtils.buildModelStrict(GraphLink, { source: link.source, target: link.target, count: link.count })),
            orphans: [...graph.orphans],
            hubs: graph.hubs.map((hub) => CommonUtils.buildModelStrict(GraphHub, { id: hub.id, in: hub.in }))
        });
    }

    /** Nearest first, then by knowledge base and path as the response names them. */
    public impactToResponse(
        dependents: readonly RankedDependent[],
        linkIds: readonly KnowledgeBaseLinkId[],
        readable: ReadonlySet<string>,
        withMetadata: boolean
    ): DocumentsImpactGetResponse {
        const byKb = new Map(linkIds.map((entry) => [entry.kb, entry.linkId]));

        return CommonUtils.buildModelStrict(DocumentsImpactGetResponse, {
            dependents: dependents.map(({ document, distance }) => {
                const visible = readable.has(document.kb);

                return CommonUtils.buildModelStrict(DocumentDependent, {
                    ...this.storageToReference(document, byKb),
                    title: visible ? document.title : null,
                    distance,
                    via: document.dependsOn.map((target) => this.storageToReference(target, byKb)).sort((a, b) => this.compareReferences(a, b)),
                    metadata: withMetadata ? (visible ? document.metadata! : null) : undefined
                });
            }).sort((a, b) => a.distance - b.distance || this.compareReferences(a, b))
        });
    }

    private storageToReference(document: DocumentReferenceDTO, byKb: ReadonlyMap<string, string>): DocumentReference {
        return CommonUtils.buildModelStrict(DocumentReference, { kb: byKb.get(document.kb)!, id: document.externalId });
    }

    /** By code unit, so that the order does not depend on a locale. */
    private compareReferences(a: DocumentReference, b: DocumentReference): number {
        if (a.kb !== b.kb) {
            return a.kb < b.kb ? -1 : 1;
        }

        return a.id < b.id ? -1 : Number(a.id > b.id);
    }

    /** Title, and the extras asked for: all null for a document the caller may not read, and for a link with none behind it. */
    private linkedDocument(
        link: Pick<DocumentForwardLinkDTO, 'title' | 'metadata' | 'computed'>,
        visible: boolean,
        include: LinkInclude
    ): Pick<DocumentForwardLink, 'title' | 'metadata' | 'computed'> {
        return {
            title: visible ? link.title ?? null : null,
            metadata: include.metadata ? (visible ? link.metadata ?? null : null) : undefined,
            computed: include.computed ? (visible ? link.computed ?? null : null) : undefined
        };
    }

    private storageToForwardLink(
        link: DocumentForwardLinkDTO,
        ownLinkId: string,
        known: ReadonlySet<string>,
        shows: (linkKb: string | null) => boolean,
        include: LinkInclude
    ): DocumentForwardLink {
        const external = link.state === 'external';
        const kb = external ? null : link.targetKb ?? ownLinkId;
        let reason: DeadLinkReason | null = null;

        if (link.state === 'outside-mirror') {
            reason = 'outside-mirror';
        } else if (CommonUtils.notNull(kb) && !known.has(kb)) {
            reason = 'unknown-kb';
        } else if (!external && !link.targetExists) {
            reason = 'missing';
        }

        return CommonUtils.buildModelStrict(DocumentForwardLink, {
            kb,
            id: external ? null : link.target,
            url: link.url,
            anchor: link.anchor,
            origin: link.origin,
            exists: external ? null : CommonUtils.isNull(reason),
            reason,
            ...this.linkedDocument(link, !external && CommonUtils.isNull(reason) && shows(kb), include)
        });
    }

    private storageToListItem(document: DocumentListItemDTO): DocumentListItem {
        return CommonUtils.buildModelStrict(DocumentListItem, {
            kb: document.kb,
            path: document.externalId,
            title: document.title,
            version: document.version,
            url: document.url,
            metadata: document.metadata,
            computed: document.computed
        });
    }
}
