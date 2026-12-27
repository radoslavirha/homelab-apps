import { isDeepStrictEqual } from 'node:util';
import { withSpan } from '@radoslavirha/otel';
import { type BaseLogger, Logger } from '@radoslavirha/tsed-logger';
import { CommonUtils, StringUtils } from '@radoslavirha/utils';
import { Inject, ProviderScope, Scope, Service } from '@tsed/di';
import picomatch from 'picomatch';
import { DocumentMapper } from '../mappers/DocumentMapper.js';
import type { EmbeddingModelConfig } from '../models/config/EmbeddingsConfig.js';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import type { KnowledgeBaseSettings } from '../models/config/KnowledgeBaseSettings.js';
import { KnowledgeBaseTelemetry } from '../otel/KnowledgeBaseTelemetry.js';
import {
    ATTR_CHUNKS_EMBEDDED,
    ATTR_DOCUMENT_CHANGE,
    ATTR_DOCUMENTS_DELETED,
    ATTR_DOCUMENTS_UPSERTED,
    ATTR_EMBEDDING_MODEL,
    ATTR_EMBEDDING_OUTCOME,
    ATTR_KNOWLEDGE_BASE_FULL,
    ATTR_KNOWLEDGE_BASE_ID,
    ATTR_KNOWLEDGE_BASE_SOURCE,
    DOCUMENT_CHANGE_VALUE_DELETE,
    DOCUMENT_CHANGE_VALUE_UNCHANGED,
    EMBEDDING_OUTCOME_VALUE_FAILURE,
    EMBEDDING_OUTCOME_VALUE_SUCCESS,
    ATTR_RULES_FINDINGS,
    INDEXER_TRACER_NAME,
    SPAN_EMBED_CHUNKS,
    SPAN_INDEX_KNOWLEDGE_BASE
} from '../otel/telemetry.js';
import type { KnowledgeBaseRules } from '../rules/KnowledgeBaseRules.js';
import { LayoutRules } from '../rules/LayoutRules.js';
import { InvalidSettingsError } from '../sources/InvalidSettingsError.js';
import type { SourceAdapter } from '../sources/SourceAdapter.js';
import type { SourceDocument } from '../sources/SourceDocument.js';
import { SourceAdapterFactory } from '../sources/SourceAdapterFactory.js';
import { SourceRoot } from '../sources/SourceRoot.enum.js';
import { ChunkDTO } from '../storage/postgres/dto/ChunkDTO.js';
import { DocumentRepository } from '../storage/postgres/DocumentRepository.js';
import { EmbeddingRepository } from '../storage/postgres/EmbeddingRepository.js';
import { KnowledgeBaseRepository } from '../storage/postgres/KnowledgeBaseRepository.js';
import { ConfigService } from './ConfigService.js';
import { DocumentParseError } from './DocumentParseError.js';
import type { ParsedDocument } from './DocumentParserService.js';
import { EmbeddingService } from './EmbeddingService.js';
import { FrontmatterRulesService } from './FrontmatterRulesService.js';
import { KnowledgeBaseRulesService } from './KnowledgeBaseRulesService.js';
import { KnowledgeBaseSettingsService } from './KnowledgeBaseSettingsService.js';
import { LinkExtractorService } from './LinkExtractorService.js';
import { MarkdownChunkerService } from './MarkdownChunkerService.js';
import { ParserProcessService } from './ParserProcessService.js';

export interface IndexResult {
    readonly cursor: string;
    readonly complete: boolean;
    readonly upserted: number;
    readonly unchanged: number;
    readonly deleted: number;
    /** Chunks given a vector in this run, per model — copied from a twin or embedded. */
    readonly embedded: Readonly<Record<string, number>>;
    /** Models whose embedding stopped early (embedder unreachable); their chunks stay pending. */
    readonly embeddingFailed: readonly string[];
    /** Models whose backlog was too large for a scheduled run; they wait for `POST /reindex`. */
    readonly embeddingDeferred: readonly string[];
}

export interface IndexOptions {
    /** Ignore the stored cursor and ask the source for everything. */
    readonly full: boolean;
    /** Started by hand (`POST /reindex`): no limit on the embedding backlog. */
    readonly manual: boolean;
    /**
     * Stops the run between documents and embedding batches, and cancels the source or embedder
     * call in flight or the document being parsed. The run then throws the signal's reason.
     */
    readonly signal?: AbortSignal;
}

/**
 * Indexes one knowledge base: what the source reports changed → chunks → the database →
 * vectors for chunks that have none.
 *
 * The order is what makes a crash harmless. Documents are written first, deletions next, and
 * the cursor last, so an interrupted run repeats from the old cursor — every step is idempotent.
 * Embedding comes after the cursor and never fails the run: with the embedder down, text is
 * searchable at once and the vectors catch up on a later run, because "pending" is simply "no
 * row for this model", not a list kept somewhere. The same order makes stopping safe: an aborted
 * run is an interrupted one, whichever step it stopped at.
 *
 * A run goes by the settings of the revision it lists. Settings that cannot be used fail it before
 * anything is written; settings that differ from those at the cursor make it list everything.
 */
@Service()
@Scope(ProviderScope.SINGLETON)
export class IndexerService {
    private readonly log: BaseLogger;

    public constructor(
        private readonly configService: ConfigService,
        private readonly sources: SourceAdapterFactory,
        private readonly knowledgeBases: KnowledgeBaseRepository,
        private readonly documents: DocumentRepository,
        private readonly embeddingRepository: EmbeddingRepository,
        private readonly embeddings: EmbeddingService,
        private readonly parser: ParserProcessService,
        private readonly documentMapper: DocumentMapper,
        private readonly rules: KnowledgeBaseRulesService,
        private readonly frontmatterRules: FrontmatterRulesService,
        private readonly settings: KnowledgeBaseSettingsService,
        @Inject(Logger) logger: Logger
    ) {
        this.log = logger.child('INDEXER');
    }

    public index(kb: KnowledgeBaseConfig, options: IndexOptions): Promise<IndexResult> {
        return withSpan({
            name: SPAN_INDEX_KNOWLEDGE_BASE,
            tracer: INDEXER_TRACER_NAME,
            attributes: {
                [ATTR_KNOWLEDGE_BASE_ID]: kb.id,
                [ATTR_KNOWLEDGE_BASE_SOURCE]: kb.source,
                [ATTR_KNOWLEDGE_BASE_FULL]: options.full
            }
        }, async (span) => {
            const instruments = KnowledgeBaseTelemetry.instruments();
            // A row whose links an older extractor wrote, or whose chunks an older chunker cut, is
            // rewritten only when the source lists it again, and a cursor lists only what changed:
            // list everything until none is left.
            const relist = options.full
                || await this.documents.hasLinksOlderThan(kb.id, LinkExtractorService.VERSION)
                || await this.documents.hasChunksOlderThan(kb.id, MarkdownChunkerService.VERSION);
            const stored = relist ? null : await this.knowledgeBases.getCursor(kb.id);
            const source = this.sources.get(kb);
            const revision = await source.head?.(options.signal);

            if (CommonUtils.isUndefined(revision)) {
                throw new Error(`The source of knowledge base "${kb.id}" reports no revision to index.`);
            }

            // Those at the cursor first: the settings service keeps the last revision asked about.
            const previous = CommonUtils.isNull(stored) || stored === revision ? undefined : await this.previous(kb, stored, options.signal);
            const settings = await this.settings.at(kb, revision, options.signal);
            // Comparing from the cursor would keep what the new settings leave out.
            const cursor = CommonUtils.isUndefined(previous) || isDeepStrictEqual(previous, settings) ? stored : null;
            const changes = await source.changes(cursor, { revision, settings, signal: options.signal });
            // Skill files, and what the KB's layout leaves out, are never stored; a complete run then
            // deletes them if stored before.
            const upserts = changes.upserts.filter((document) => !this.excluded(source, settings, document.externalId));

            // The rules at the revision being indexed; read once per revision, reading them never fails the run.
            const rules = await this.rules.at(kb, changes.cursor, options.signal);
            options.signal?.throwIfAborted();

            let upserted = 0;
            let unchanged = 0;
            let findings = 0;

            for (const document of upserts) {
                options.signal?.throwIfAborted();

                // Postgres refuses a NUL byte in text and jsonb on every run, so one such file (a
                // UTF-16 markdown file, say) would fail the knowledge base forever. Skip only that:
                // any other storage error is worth a retry and still fails the run, cursor untouched.
                if (this.holdsNul(document)) {
                    await this.skip(kb, document, 'holds a NUL byte, which Postgres cannot store');
                    continue;
                }

                let parsed: ParsedDocument;

                try {
                    parsed = await this.parse(kb, settings, document, options.signal);
                } catch (error) {
                    // Only what is the document's own fault: an abort ends the run, and a parser
                    // that does not start fails it, cursor untouched.
                    if (!(error instanceof DocumentParseError)) {
                        throw error;
                    }

                    await this.skip(kb, document, error.message);
                    continue;
                }

                // A document that breaks the KB's schemas (pushed past the API) is reported, never skipped.
                findings += this.report(kb, settings, rules, document);

                const change = await this.documents.upsert(
                    this.documentMapper.sourceToStorage(kb.id, { ...document, title: parsed.title }),
                    kb.tsConfig,
                    parsed.chunks.map((chunk) => CommonUtils.buildModelStrict(ChunkDTO, { ...chunk })),
                    this.documentMapper.linksToStorage(parsed.links),
                    LinkExtractorService.VERSION,
                    MarkdownChunkerService.VERSION
                );

                if (change === DOCUMENT_CHANGE_VALUE_UNCHANGED) {
                    unchanged++;
                } else {
                    upserted++;
                }
                instruments.documentsIndexed.add(1, { [ATTR_KNOWLEDGE_BASE_ID]: kb.id, [ATTR_DOCUMENT_CHANGE]: change });
            }

            // Before deletions: a renamed file's old chunks still hold the vectors its new ones can reuse.
            const embedded: Record<string, number> = {};

            for (const model of kb.models) {
                embedded[model] = await this.embeddingRepository.copyByHash(kb.id, model);
            }

            options.signal?.throwIfAborted();

            const upsertedIds = upserts.map((document) => document.externalId);
            // A path can be both: a source may report a rewrite as a rename (git pairs a rewritten
            // file with another), so the old path is reported deleted while it still exists.
            const deleted = changes.complete
                ? await this.documents.deleteAllExcept(kb.id, upsertedIds)
                : await this.documents.delete(kb.id, changes.deletes.filter((id) => !upsertedIds.includes(id)));

            if (deleted > 0) {
                instruments.documentsIndexed.add(deleted, { [ATTR_KNOWLEDGE_BASE_ID]: kb.id, [ATTR_DOCUMENT_CHANGE]: DOCUMENT_CHANGE_VALUE_DELETE });
            }

            await this.knowledgeBases.setCursor(kb.id, changes.cursor);

            const embeddingFailed: string[] = [];
            const embeddingDeferred: string[] = [];
            const { maxScheduledEmbeddings } = this.configService.config.indexer;

            for (const name of kb.models) {
                if (!options.manual) {
                    const backlog = await this.embeddingRepository.countPending(kb.id, name);

                    if (backlog > maxScheduledEmbeddings) {
                        this.log.warn('Embedding backlog too large for a scheduled run; POST /reindex to embed it.', {
                            event: 'INDEXER_EMBED_DEFERRED',
                            knowledgeBase: kb.id,
                            model: name,
                            pending: backlog,
                            limit: maxScheduledEmbeddings
                        });
                        embeddingDeferred.push(name);
                        continue;
                    }
                }

                const count = await this.embedPending(kb, this.embeddings.model(name)!, options.signal);

                embedded[name] += count.embedded;

                if (count.failed) {
                    embeddingFailed.push(name);
                }
            }

            span.setAttributes({
                [ATTR_DOCUMENTS_UPSERTED]: upserted,
                [ATTR_DOCUMENTS_DELETED]: deleted,
                [ATTR_CHUNKS_EMBEDDED]: Object.values(embedded).reduce((sum, count) => sum + count, 0),
                [ATTR_RULES_FINDINGS]: findings
            });

            return {
                cursor: changes.cursor,
                complete: changes.complete,
                upserted,
                unchanged,
                deleted,
                embedded,
                embeddingFailed,
                embeddingDeferred
            };
        });
    }

    /** The settings at the cursor; `null` when they cannot be used, so they match no others. */
    private async previous(kb: KnowledgeBaseConfig, cursor: string, signal?: AbortSignal): Promise<KnowledgeBaseSettings | null> {
        try {
            return await this.settings.at(kb, cursor, signal);
        } catch (error) {
            if (error instanceof InvalidSettingsError) {
                return null;
            }

            throw error;
        }
    }

    /**
     * Whether the document at `id` stays out of the index: it lies under `skillsPath`, or the KB's
     * `layout` leaves it out, which it only ever does inside the content root.
     */
    private excluded(source: SourceAdapter, settings: KnowledgeBaseSettings, id: string): boolean {
        if (CommonUtils.notUndefined(settings.skillsPath) && id.startsWith(settings.skillsPath)) {
            return true;
        }

        const location = source.locate?.(id, settings) ?? null;

        return location?.root === SourceRoot.Content && LayoutRules.excludes(settings.layout, location.relative);
    }

    /** The document's title, chunks and links; no links under `linksExclude`. */
    private parse(kb: KnowledgeBaseConfig, settings: KnowledgeBaseSettings, document: SourceDocument, signal?: AbortSignal): Promise<ParsedDocument> {
        return this.parser.parse({
            externalId: document.externalId,
            content: document.content,
            contentType: settings.contentType,
            title: document.title,
            name: document.name,
            roots: { contentRoot: settings.contentRoot, mirrorRoot: settings.mirrorRoot },
            maxChars: kb.chunking.maxChars,
            overlapChars: kb.chunking.overlapChars,
            withLinks: !picomatch.isMatch(document.externalId, settings.linksExclude, { dot: true }),
            impactKeys: settings.impactKeys ?? []
        }, signal);
    }

    /**
     * Leaves out a document that fails the same way on every run, so that it does not stop the
     * others. A row it had before keeps its old content; at an older links or chunks version it
     * would make every later run list the whole tree again. Its id stays among the listed ones, so
     * a complete snapshot does not delete it either.
     */
    private async skip(kb: KnowledgeBaseConfig, document: SourceDocument, reason: string): Promise<void> {
        this.log.error(`Document ${reason}; skipped.`, {
            event: 'INDEXER_DOCUMENT_SKIPPED',
            knowledgeBase: kb.id,
            externalId: document.externalId
        });
        await this.documents.markLinksVersion(kb.id, document.externalId, LinkExtractorService.VERSION);
        await this.documents.markChunksVersion(kb.id, document.externalId, MarkdownChunkerService.VERSION);
    }

    /**
     * Logs and counts how the document's frontmatter breaks the KB's schemas at the indexed revision;
     * returns how many findings there were.
     */
    private report(kb: KnowledgeBaseConfig, settings: KnowledgeBaseSettings, rules: KnowledgeBaseRules, document: SourceDocument): number {
        const findings = this.frontmatterRules.findings(kb, settings, rules, document.externalId, document.metadata);

        if (CommonUtils.isEmpty(findings)) {
            return 0;
        }

        this.log.warn('Document breaks the knowledge base\'s frontmatter rules; indexed anyway.', {
            event: 'INDEXER_RULES_FINDINGS',
            knowledgeBase: kb.id,
            externalId: document.externalId,
            revision: rules.revision,
            findings: findings.map((finding) => `${finding.file} ${finding.path}: ${finding.message}`)
        });
        KnowledgeBaseTelemetry.instruments().rulesFindings.add(findings.length, { [ATTR_KNOWLEDGE_BASE_ID]: kb.id });

        return findings.length;
    }

    /** Whether any text of the document, its metadata keys and values included, holds a NUL byte. */
    private holdsNul(document: SourceDocument): boolean {
        let found = false;

        JSON.stringify(document, (key: string, value: string | object | null) => {
            if (key.includes('\0') || (StringUtils.isString(value) && value.includes('\0'))) {
                found = true;
            }

            return value;
        });

        return found;
    }

    /**
     * Embeds every chunk of the KB that has no vector from `model`, a batch at a time. Stops at
     * the first embedder failure: the rest stays pending for the next run. An abort is not an
     * embedder failure: it ends the run.
     */
    private embedPending(kb: KnowledgeBaseConfig, model: EmbeddingModelConfig, signal?: AbortSignal): Promise<{ embedded: number; failed: boolean }> {
        return withSpan({
            name: SPAN_EMBED_CHUNKS,
            tracer: INDEXER_TRACER_NAME,
            attributes: { [ATTR_KNOWLEDGE_BASE_ID]: kb.id, [ATTR_EMBEDDING_MODEL]: model.name }
        }, async (span) => {
            const { batchSize } = this.configService.config.embeddings;
            const counter = KnowledgeBaseTelemetry.instruments().chunksEmbedded;
            let embedded = 0;

            for (;;) {
                signal?.throwIfAborted();

                const batch = await this.embeddingRepository.pending(kb.id, model.name, batchSize);

                if (CommonUtils.isEmpty(batch)) {
                    break;
                }

                let vectors: number[][];

                try {
                    vectors = await this.embeddings.embedDocuments(model, batch, signal);
                } catch (error) {
                    signal?.throwIfAborted();
                    counter.add(batch.length, { [ATTR_EMBEDDING_MODEL]: model.name, [ATTR_EMBEDDING_OUTCOME]: EMBEDDING_OUTCOME_VALUE_FAILURE });
                    this.log.warn('Embedding failed; chunks stay pending until the next run.', {
                        event: 'INDEXER_EMBED_FAILED',
                        knowledgeBase: kb.id,
                        model: model.name,
                        error: error instanceof Error ? error.message : String(error)
                    });
                    span.setAttribute(ATTR_CHUNKS_EMBEDDED, embedded);

                    return { embedded, failed: true };
                }

                const inserted = await this.embeddingRepository.insert(
                    model.name,
                    batch.map((chunk, index) => ({ chunkId: chunk.id, vector: vectors[index] }))
                );

                counter.add(batch.length, { [ATTR_EMBEDDING_MODEL]: model.name, [ATTR_EMBEDDING_OUTCOME]: EMBEDDING_OUTCOME_VALUE_SUCCESS });
                embedded += inserted;

                // Nothing stored means every chunk of the batch vanished meanwhile; asking again
                // would loop on the same rows forever.
                if (inserted === 0) {
                    break;
                }
            }

            span.setAttribute(ATTR_CHUNKS_EMBEDDED, embedded);

            return { embedded, failed: false };
        });
    }
}
