import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { DocumentMapper } from '../mappers/DocumentMapper.js';
import type { DocumentsListGetResponse } from '../models/DocumentsListGetResponse.js';
import { DocumentListService } from '../services/DocumentListService.js';
import { KnowledgeBaseAccessService } from '../services/KnowledgeBaseAccessService.js';
import { MetadataFilterService } from '../services/MetadataFilterService.js';

/** A page when the caller asks for no size. */
export const DOCUMENTS_LIST_DEFAULT_LIMIT = 100;

export interface DocumentsListParams {
    readonly kb?: string;
    readonly filter?: string;
    readonly prefix?: string;
    readonly cursor?: string;
    readonly limit?: number;
}

@Injectable()
@Scope(ProviderScope.SINGLETON)
export class DocumentsListGetHandler {
    public constructor(
        private readonly access: KnowledgeBaseAccessService,
        private readonly filters: MetadataFilterService,
        private readonly list: DocumentListService,
        private readonly mapper: DocumentMapper
    ) {}

    public async execute(params: DocumentsListParams): Promise<DocumentsListGetResponse> {
        const page = await this.list.list({
            knowledgeBases: await this.access.serving(params.kb),
            filter: this.filters.parse(params.filter),
            prefix: params.prefix,
            cursor: params.cursor,
            limit: params.limit ?? DOCUMENTS_LIST_DEFAULT_LIMIT
        });

        return this.mapper.storageToListResponse(page.documents, page.nextCursor);
    }
}
