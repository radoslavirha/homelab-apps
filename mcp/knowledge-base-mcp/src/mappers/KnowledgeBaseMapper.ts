import { CommonUtils, DefaultsUtil, MappingUtils } from '@radoslavirha/utils';
import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { Conflict } from '@tsed/exceptions';
import type { ConventionsResponseDTO } from '../endpoints/knowledge-base-api/dto/ConventionsResponseDTO.js';
import type { DocumentBacklinkDTO } from '../endpoints/knowledge-base-api/dto/DocumentBacklinkDTO.js';
import type { DocumentDeleteResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentDeleteResponseDTO.js';
import { DocumentDeleteRequestDTO } from '../endpoints/knowledge-base-api/dto/DocumentDeleteRequestDTO.js';
import type { DocumentLinksResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentLinksResponseDTO.js';
import type { DocumentListItemDTO } from '../endpoints/knowledge-base-api/dto/DocumentListItemDTO.js';
import type { DocumentListResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentListResponseDTO.js';
import type { DocumentResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentResponseDTO.js';
import { DocumentWriteRequestDTO } from '../endpoints/knowledge-base-api/dto/DocumentWriteRequestDTO.js';
import type { DocumentWriteResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentWriteResponseDTO.js';
import type { DocumentsGraphResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentsGraphResponseDTO.js';
import type { DocumentsImpactResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentsImpactResponseDTO.js';
import type { GraphNodeDTO } from '../endpoints/knowledge-base-api/dto/GraphNodeDTO.js';
import type { SearchResponseDTO } from '../endpoints/knowledge-base-api/dto/SearchResponseDTO.js';
import type { SearchResultDTO } from '../endpoints/knowledge-base-api/dto/SearchResultDTO.js';
import { Backlink } from '../models/Backlink.js';
import { ConventionsOutput } from '../models/ConventionsOutput.js';
import { CurrentDocument } from '../models/CurrentDocument.js';
import type { DeleteInput } from '../models/DeleteInput.js';
import { DeleteOutput } from '../models/DeleteOutput.js';
import { DocumentDependent } from '../models/DocumentDependent.js';
import { DocumentReference } from '../models/DocumentReference.js';
import { ForwardLink } from '../models/ForwardLink.js';
import { GraphDeadLink } from '../models/GraphDeadLink.js';
import { GraphDocument } from '../models/GraphDocument.js';
import { ImpactOutput } from '../models/ImpactOutput.js';
import type { LinkAuditKind, LinkAuditMode } from '../models/LinkAuditInput.js';
import { LinkAuditOutput } from '../models/LinkAuditOutput.js';
import { LinksOutput } from '../models/LinksOutput.js';
import { ListedDocument } from '../models/ListedDocument.js';
import { ListOutput } from '../models/ListOutput.js';
import { ReadOutput } from '../models/ReadOutput.js';
import { SearchHit } from '../models/SearchHit.js';
import { SearchOutput } from '../models/SearchOutput.js';
import type { WriteInput } from '../models/WriteInput.js';
import { WriteOutput } from '../models/WriteOutput.js';
import { WriteRefusal } from '../models/WriteRefusal.js';

/** platform-mcp's `code` for a tool that threw a `Conflict`; a refusal reads the same. */
const CONFLICT_CODE = 'E_MCP_TOOL_CONFLICT';

/**
 * Tool inputs to knowledge-base-api's requests, and its answers to the tools' outputs. The
 * knowledge base is the endpoint's, never the caller's: it comes in as `kb`.
 */
@Injectable()
@Scope(ProviderScope.SINGLETON)
export class KnowledgeBaseMapper extends MappingUtils {
    /** `reserved` is left out when the search did not look for it, and empty when there is none beyond the hits. */
    public toSearch(response: SearchResponseDTO, reserved?: SearchResultDTO[]): SearchOutput {
        return CommonUtils.buildModelStrict(SearchOutput, {
            hits: response.results.map((result) => this.toHit(result)),
            reserved: reserved?.map((result) => this.toHit(result))
        });
    }

    /**
     * The document id under `id`, as `search` and `read` name it; no `kb`: the endpoint is the knowledge base. The API
     * always sends the metadata; it is dropped unless asked for, so that a long page stays readable.
     */
    public toList(response: DocumentListResponseDTO, withMetadata: boolean): ListOutput {
        return CommonUtils.buildModelStrict(ListOutput, {
            documents: response.documents.map((document) => this.toListed(document, withMetadata)),
            nextCursor: response.nextCursor
        });
    }

    /** A knowledge base that publishes no conventions reads as empty markdown, not as an error. */
    public toConventions(response: ConventionsResponseDTO): ConventionsOutput {
        return CommonUtils.buildModelStrict(ConventionsOutput, {
            id: response.id,
            path: response.path,
            markdown: DefaultsUtil.string(response.markdown, '')
        });
    }

    public toRead(document: DocumentResponseDTO): ReadOutput {
        return CommonUtils.buildModelStrict(ReadOutput, {
            id: document.externalId,
            title: document.title,
            date: document.date,
            metadata: document.metadata,
            computed: document.computed,
            version: document.version,
            markdown: document.content
        });
    }

    /**
     * The links of a document. knowledge-base-api answers this server's own client, which reads every
     * knowledge base, so it fills in the linked document's fields whatever the caller may read. They
     * are kept only for a link into a knowledge base of `readable` (link ids).
     */
    public toLinks(response: DocumentLinksResponseDTO, readable: ReadonlySet<string>): LinksOutput {
        return CommonUtils.buildModelStrict(LinksOutput, {
            forward: response.forward.map((link) => CommonUtils.buildModelStrict(ForwardLink, {
                kb: link.kb,
                id: link.id,
                url: link.url,
                anchor: link.anchor,
                origin: link.origin,
                exists: link.exists,
                reason: link.reason,
                ...this.linkedDocument(link, readable)
            })),
            backlinks: response.backlinks.map((link) => CommonUtils.buildModelStrict(Backlink, {
                kb: link.kb,
                id: link.id,
                anchor: link.anchor,
                origin: link.origin,
                ...this.linkedDocument(link, readable)
            }))
        });
    }

    /** The dependents in the API's order. Their title and metadata are kept as for {@link toLinks}. */
    public toImpact(response: DocumentsImpactResponseDTO, readable: ReadonlySet<string>): ImpactOutput {
        return CommonUtils.buildModelStrict(ImpactOutput, {
            dependents: response.dependents.map((dependent) => {
                const { title, metadata } = this.linkedDocument(dependent, readable);

                return CommonUtils.buildModelStrict(DocumentDependent, {
                    kb: dependent.kb,
                    id: dependent.id,
                    title,
                    distance: dependent.distance,
                    via: dependent.via.map(({ kb, id }) => CommonUtils.buildModelStrict(DocumentReference, { kb, id })),
                    metadata
                });
            })
        });
    }

    /**
     * One list out of the graph, never its nodes and links. Only `doc` nodes are listed, by their document id.
     * `orphans` follows `mode`: `both` is the API's own orphan list, `incoming` and `outgoing` read the degrees.
     */
    public toLinkAudit(response: DocumentsGraphResponseDTO, kind: LinkAuditKind, mode: LinkAuditMode = 'both'): LinkAuditOutput {
        const nodes = new Map(response.nodes.map((node) => [node.id, node]));
        const documents = this.graphDocuments(response, nodes, kind, mode);

        return CommonUtils.buildModelStrict(LinkAuditOutput, {
            kind,
            documents: documents.map((node) => CommonUtils.buildModelStrict(GraphDocument, {
                id: node.docId as string,
                title: this.orNull(node.title)
            })),
            dead: kind === 'dead' ? this.linkAuditDead(response, nodes) : []
        });
    }

    public toDocumentWriteRequest(input: WriteInput, kb: string): DocumentWriteRequestDTO {
        return CommonUtils.buildModelStrict(DocumentWriteRequestDTO, {
            kb,
            id: input.id,
            content: input.content,
            version: input.version,
            message: input.message
        });
    }

    public toWrite(response: DocumentWriteResponseDTO): WriteOutput {
        return CommonUtils.buildModelStrict(WriteOutput, { id: response.id, version: response.version, commit: response.commit });
    }

    public toDocumentDeleteRequest(input: DeleteInput, kb: string): DocumentDeleteRequestDTO {
        return CommonUtils.buildModelStrict(DocumentDeleteRequestDTO, { kb, id: input.id, version: input.version, reason: input.reason });
    }

    public toDelete(response: DocumentDeleteResponseDTO): DeleteOutput {
        return CommonUtils.buildModelStrict(DeleteOutput, { id: response.id, commit: response.commit });
    }

    /** A refused write's message, and the document as it is now, which the caller applies its change to. */
    public toRefusal(message: string, content: string, version: string): WriteRefusal {
        return CommonUtils.buildModelStrict(WriteRefusal, {
            statusCode: Conflict.STATUS,
            code: CONFLICT_CODE,
            message,
            current: CommonUtils.buildModelStrict(CurrentDocument, { content, version })
        });
    }

    /**
     * The fields of the document behind a link or a dependency, as the API answers a caller who may not read it: null,
     * and `metadata` and `computed` still left out when they were not asked for.
     */
    private linkedDocument(
        link: Pick<DocumentBacklinkDTO, 'title' | 'metadata' | 'computed'> & { readonly kb: string | null },
        readable: ReadonlySet<string>
    ): Pick<ForwardLink, 'title' | 'metadata' | 'computed'> {
        if (CommonUtils.notNil(link.kb) && readable.has(link.kb)) {
            return { title: link.title, metadata: link.metadata, computed: link.computed };
        }

        return {
            title: null,
            metadata: CommonUtils.isUndefined(link.metadata) ? undefined : null,
            computed: CommonUtils.isUndefined(link.computed) ? undefined : null
        };
    }

    private orNull(value: string | null | undefined): string | null {
        return CommonUtils.isNil(value) ? null : value;
    }

    private graphDocuments(response: DocumentsGraphResponseDTO, nodes: Map<string, GraphNodeDTO>, kind: LinkAuditKind, mode: LinkAuditMode): GraphNodeDTO[] {
        let ids: string[] = [];

        if (kind === 'hubs') {
            ids = response.hubs.map((hub) => hub.id);
        } else if (kind === 'orphans') {
            ids = mode === 'both'
                ? response.orphans
                : response.nodes.filter((node) => (mode === 'incoming' ? node.in : node.out) === 0).map((node) => node.id);
        }

        return ids
            .map((id) => nodes.get(id))
            .filter((node): node is GraphNodeDTO => CommonUtils.notNil(node) && node.kind === 'doc' && CommonUtils.notNil(node.docId));
    }

    private linkAuditDead(response: DocumentsGraphResponseDTO, nodes: Map<string, GraphNodeDTO>): GraphDeadLink[] {
        return response.links.flatMap((link) => {
            const source = nodes.get(link.source);
            const target = nodes.get(link.target);

            return CommonUtils.notNil(source) && source.kind === 'doc' && CommonUtils.notNil(target) && target.kind === 'missing'
                ? [CommonUtils.buildModelStrict(GraphDeadLink, { source: source.docId as string, target: target.id, reason: DefaultsUtil.string(target.reason, 'missing') })]
                : [];
        });
    }

    private toListed({ path, title, version, url, metadata, computed }: DocumentListItemDTO, withMetadata: boolean): ListedDocument {
        return CommonUtils.buildModelStrict(ListedDocument, {
            id: path,
            title,
            ...(withMetadata ? { version, url, metadata, computed } : {})
        });
    }

    private toHit(result: SearchResultDTO): SearchHit {
        return CommonUtils.buildModelStrict(SearchHit, {
            id: result.externalId,
            anchor: result.anchor,
            title: result.title,
            heading: result.heading,
            snippet: result.snippet,
            date: result.date,
            metadata: result.metadata,
            computed: result.computed
        });
    }
}
