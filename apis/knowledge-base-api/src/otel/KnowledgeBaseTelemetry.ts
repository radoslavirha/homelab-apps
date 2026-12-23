import { metrics, type Counter, type MeterProvider, type ObservableGauge } from '@opentelemetry/api';
import { getMeter } from '@radoslavirha/otel';
import { CommonUtils } from '@radoslavirha/utils';
import {
    ATTR_KNOWLEDGE_BASE_ID,
    KNOWLEDGE_BASE_METER_NAME,
    METRIC_CHUNKS_EMBEDDED,
    METRIC_DOCUMENTS_INDEXED,
    METRIC_INDEX_LAST_SUCCESS,
    METRIC_RULES_FINDINGS,
    METRIC_SEARCHES
} from './telemetry.js';

export interface KnowledgeBaseInstruments {
    readonly documentsIndexed: Counter;
    readonly chunksEmbedded: Counter;
    readonly searches: Counter;
    readonly rulesFindings: Counter;
    readonly lastSuccess: ObservableGauge;
}

/** This API's own metric instruments, and the state the last-success gauge observes. */
export class KnowledgeBaseTelemetry {
    /** Last successful run per KB, observed by the gauge on every collection. */
    private static readonly lastSuccessByKnowledgeBase = new Map<string, number>();

    /**
     * Instruments, built once per meter provider — the metrics API has no proxy provider, so an
     * instrument created at module load would bind to the no-op provider forever (same reasoning as
     * `jobTelemetry` in `@radoslavirha/otel`).
     */
    private static readonly instrumentsByProvider = new WeakMap<MeterProvider, KnowledgeBaseInstruments>();

    public static instruments(): KnowledgeBaseInstruments {
        const provider = metrics.getMeterProvider();
        const cached = KnowledgeBaseTelemetry.instrumentsByProvider.get(provider);

        if (CommonUtils.notUndefined(cached)) {
            return cached;
        }

        const meter = getMeter(KNOWLEDGE_BASE_METER_NAME);
        const lastSuccess = meter.createObservableGauge(METRIC_INDEX_LAST_SUCCESS, {
            description: 'Unix time of the last successful indexing run of a knowledge base.',
            unit: 's'
        });

        lastSuccess.addCallback((result) => {
            for (const [kb, seconds] of KnowledgeBaseTelemetry.lastSuccessByKnowledgeBase) {
                result.observe(seconds, { [ATTR_KNOWLEDGE_BASE_ID]: kb });
            }
        });

        const created: KnowledgeBaseInstruments = {
            documentsIndexed: meter.createCounter(METRIC_DOCUMENTS_INDEXED, {
                description: 'Documents written, left unchanged or deleted by the indexer.',
                unit: '{document}'
            }),
            chunksEmbedded: meter.createCounter(METRIC_CHUNKS_EMBEDDED, {
                description: 'Chunks sent to the embedding model.',
                unit: '{chunk}'
            }),
            searches: meter.createCounter(METRIC_SEARCHES, {
                description: 'Searches answered, by whether the vector leg ran.',
                unit: '{search}'
            }),
            rulesFindings: meter.createCounter(METRIC_RULES_FINDINGS, {
                description: 'Ways indexed documents break their knowledge base\'s frontmatter schemas; the documents are indexed anyway.',
                unit: '{finding}'
            }),
            lastSuccess
        };

        KnowledgeBaseTelemetry.instrumentsByProvider.set(provider, created);

        return created;
    }

    /** Records a successful run for the gauge. `at` defaults to now. */
    public static recordIndexSuccess(kb: string, at: Date = new Date()): void {
        // Building the instruments here registers the gauge callback even if nothing else has yet.
        KnowledgeBaseTelemetry.instruments();
        KnowledgeBaseTelemetry.lastSuccessByKnowledgeBase.set(kb, Math.floor(at.getTime() / 1000));
    }
}
