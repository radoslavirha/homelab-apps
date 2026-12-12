/**
 * Every name this app puts on a span or a metric, in one place.
 *
 * Span names, attribute keys and `job.name` values are a query contract: a Grafana panel breaks
 * silently when one drifts. Constants make the drift a compile error.
 *
 * Cardinality: `knowledge_base.id` and `knowledge_base.embedding.model` are bounded by
 * configuration (a handful of KBs, one or two models each) — never a document id or a path.
 */

/** Instrumentation scope for the indexing loop. */
export const INDEXER_TRACER_NAME = 'knowledge-base-indexer';

/** Instrumentation scope for this app's own metrics. */
export const KNOWLEDGE_BASE_METER_NAME = 'knowledge-base';

/** Root span of one loop run, and the span of one knowledge base inside it. */
export const SPAN_INDEX_RUN = 'index knowledge bases';
export const SPAN_INDEX_KNOWLEDGE_BASE = 'index knowledge base';
export const SPAN_EMBED_CHUNKS = 'embed chunks';

/**
 * `job.name` of the indexing loop. One run indexes every configured KB; each KB is one
 * `job.run.items` item, so a KB that fails while the others succeed is visible as an item
 * failure inside a successful run.
 */
export const JOB_INDEX_KNOWLEDGE_BASES = 'index_knowledge_bases';

export const ATTR_KNOWLEDGE_BASE_ID = 'knowledge_base.id';
export const ATTR_KNOWLEDGE_BASE_SOURCE = 'knowledge_base.source';
export const ATTR_KNOWLEDGE_BASE_FULL = 'knowledge_base.index.full';
export const ATTR_DOCUMENT_CHANGE = 'knowledge_base.document.change';
export const ATTR_EMBEDDING_MODEL = 'knowledge_base.embedding.model';
export const ATTR_EMBEDDING_OUTCOME = 'knowledge_base.embedding.outcome';
export const ATTR_SEARCH_MODE = 'knowledge_base.search.mode';
/** Span-only quantities. */
export const ATTR_DOCUMENTS_UPSERTED = 'knowledge_base.documents.upserted';
export const ATTR_DOCUMENTS_DELETED = 'knowledge_base.documents.deleted';
export const ATTR_CHUNKS_EMBEDDED = 'knowledge_base.chunks.embedded';
export const ATTR_RULES_FINDINGS = 'knowledge_base.rules.findings';

export const EMBEDDING_OUTCOME_VALUE_SUCCESS = 'success';
export const EMBEDDING_OUTCOME_VALUE_FAILURE = 'failure';

export const SEARCH_MODE_VALUE_HYBRID = 'hybrid';
export const SEARCH_MODE_VALUE_VECTOR = 'vector';
export const SEARCH_MODE_VALUE_FULLTEXT = 'fulltext';

export const DOCUMENT_CHANGE_VALUE_UPSERT = 'upsert';
export const DOCUMENT_CHANGE_VALUE_UNCHANGED = 'unchanged';
export const DOCUMENT_CHANGE_VALUE_DELETE = 'delete';
export type DocumentChange =
    typeof DOCUMENT_CHANGE_VALUE_UPSERT | typeof DOCUMENT_CHANGE_VALUE_UNCHANGED | typeof DOCUMENT_CHANGE_VALUE_DELETE;

/**
 * Documents written or removed by the indexer. `unchanged` is a document the source reported
 * whose content was already stored — a full rebuild is mostly those.
 */
export const METRIC_DOCUMENTS_INDEXED = 'knowledge_base.documents.indexed';

/** Chunks sent to the embedder, by model and outcome. */
export const METRIC_CHUNKS_EMBEDDED = 'knowledge_base.chunks.embedded';

/**
 * Unix time of the last successful run per KB, in seconds. `time() - <this>` is the age of the
 * index — the number to alert on, since a loop that keeps failing still has a run rate.
 */
export const METRIC_INDEX_LAST_SUCCESS = 'knowledge_base.index.last_success';

/**
 * Ways indexed documents break their KB's frontmatter schemas, counted as the indexer meets them
 * (one per finding, each time a document is indexed), by KB. The documents are indexed anyway; the
 * log line `INDEXER_RULES_FINDINGS` names each one. A rate above zero after a run means someone
 * pushed past the rules or the rules changed.
 */
export const METRIC_RULES_FINDINGS = 'knowledge_base.rules.findings';

/** Searches answered, by mode — `fulltext` rising means the embedder is unreachable (or no model is configured). */
export const METRIC_SEARCHES = 'knowledge_base.searches';

/** Instrumentation scope for database migrations. */
export const MIGRATIONS_TRACER_NAME = 'migrations';

/** Root span of the `migrate up` command. */
export const SPAN_MIGRATE_UP = 'migrate up';

/** `job.name` of the `migrate up` command. `snake_case`: it is a metric attribute value. */
export const JOB_MIGRATE_UP = 'migrate_up';
