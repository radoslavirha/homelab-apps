import { CommonUtils, MappingUtils, ObjectUtils } from '@radoslavirha/utils';
import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { DocumentListItem } from '../models/DocumentListItem.js';
import { DocumentsGetResponse } from '../models/DocumentsGetResponse.js';
import { DocumentsListGetResponse } from '../models/DocumentsListGetResponse.js';
import type { LinkEdge } from '../services/LinkExtractorService.js';
import type { SourceDocument } from '../sources/SourceDocument.js';
import { DocumentDTO } from '../storage/postgres/dto/DocumentDTO.js';
import { DocumentLinkDTO } from '../storage/postgres/dto/DocumentLinkDTO.js';
import type { DocumentListItemDTO } from '../storage/postgres/dto/DocumentListItemDTO.js';

/**
 * A document between its three shapes: as a source reports it, as it is stored, and as
 * `GET /documents` returns it — a stored listing row as `GET /documents/list` returns it, and
 * the links extracted from a document as they are stored.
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
            state: edge.state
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
