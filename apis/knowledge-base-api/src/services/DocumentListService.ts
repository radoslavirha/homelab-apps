import { ArrayUtils, CommonUtils, StringUtils } from '@radoslavirha/utils';
import { ProviderScope, Scope, Service } from '@tsed/di';
import { BadRequest } from '@tsed/exceptions';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import type { MetadataFilter } from '../models/MetadataFilter.js';
import type { DocumentListItemDTO } from '../storage/postgres/dto/DocumentListItemDTO.js';
import { type DocumentListPosition, DocumentRepository } from '../storage/postgres/DocumentRepository.js';

export interface DocumentListQuery {
    /** Already narrowed to what the caller may read. */
    readonly knowledgeBases: readonly KnowledgeBaseConfig[];
    readonly filter: MetadataFilter;
    readonly prefix?: string;
    /** `nextCursor` of the previous page; unset for the first. */
    readonly cursor?: string;
    readonly limit: number;
}

export interface DocumentListPage {
    readonly documents: readonly DocumentListItemDTO[];
    /** Null on the last page. */
    readonly nextCursor: string | null;
}

/**
 * Lists documents page by page, in `(kb, path)` order. The cursor is the last document of a
 * page — opaque to callers, base64url JSON `[kb, path]` — so a page never skips or repeats a
 * document that was there before and after, whatever the indexer changes in between.
 */
@Service()
@Scope(ProviderScope.SINGLETON)
export class DocumentListService {
    public constructor(private readonly documents: DocumentRepository) {}

    public async list(query: DocumentListQuery): Promise<DocumentListPage> {
        const after = CommonUtils.isUndefined(query.cursor) ? null : DocumentListService.decode(query.cursor);
        const prefix = StringUtils.isNotEmpty(query.prefix) ? query.prefix : null;
        // One more than asked for says whether there is a next page, without a count.
        const rows = await this.documents.list(query.knowledgeBases.map((kb) => kb.id), query.filter, prefix, after, query.limit + 1);
        const documents = rows.slice(0, query.limit);
        const last = documents.at(-1);

        return {
            documents,
            nextCursor: rows.length > query.limit && CommonUtils.notUndefined(last) ? DocumentListService.encode(last) : null
        };
    }

    private static encode(document: DocumentListItemDTO): string {
        return Buffer.from(JSON.stringify([document.kb, document.externalId]), 'utf-8').toString('base64url');
    }

    private static decode(cursor: string): DocumentListPosition {
        let parsed: unknown;

        try {
            parsed = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf-8'));
        } catch {
            parsed = null;
        }

        if (!ArrayUtils.isArray(parsed) || parsed.length !== 2 || !parsed.every((part) => StringUtils.isString(part))) {
            throw new BadRequest('Invalid cursor; pass nextCursor from the previous page as it is.');
        }

        return { kb: parsed[0] as string, externalId: parsed[1] as string };
    }
}
