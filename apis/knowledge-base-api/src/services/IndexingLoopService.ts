import {
    JOB_OUTCOME_VALUE_FAILURE,
    JOB_OUTCOME_VALUE_SUCCESS,
    JOB_SKIP_REASON_VALUE_OVERRUN,
    recordJobSkip,
    runJob
} from '@radoslavirha/otel';
import { type BaseLogger, Logger } from '@radoslavirha/tsed-logger';
import { CommonUtils } from '@radoslavirha/utils';
import { getAsyncStore, Inject, ProviderScope, Scope, Service } from '@tsed/di';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import { RunOutcome } from '../models/RunOutcome.enum.js';
import { RunStart } from '../models/RunStart.enum.js';
import { KnowledgeBaseTelemetry } from '../otel/KnowledgeBaseTelemetry.js';
import {
    ATTR_KNOWLEDGE_BASE_FULL,
    INDEXER_TRACER_NAME,
    JOB_INDEX_KNOWLEDGE_BASES,
    SPAN_INDEX_RUN
} from '../otel/telemetry.js';
import { LOCK_INDEX } from '../storage/postgres/AdvisoryLock.js';
import { KnowledgeBaseRepository } from '../storage/postgres/KnowledgeBaseRepository.js';
import { PostgresService } from '../storage/postgres/PostgresService.js';
import { ConfigService } from './ConfigService.js';
import { IndexerService } from './IndexerService.js';

export interface RunRequest {
    /** Ids of the knowledge bases to index. */
    readonly knowledgeBases: readonly string[];
    /** Ignore the stored cursor and ask the source for everything. */
    readonly full: boolean;
    /**
     * Started by hand (`POST /reindex`). Only a manual run builds a knowledge base that was never
     * indexed or embeds a backlog above `indexer.maxScheduledEmbeddings`.
     */
    readonly manual: boolean;
}

/** Told how a triggered run started: once, as soon as the index lock is taken or refused. */
interface StartListener {
    resolve(start: RunStart): void;
    reject(error: unknown): void;
}

/**
 * The background loop: a **self-rescheduling chain** — the next run is armed in `finally`,
 * `intervalMs` after the previous one ended, so runs in this pod never overlap; they run late
 * instead. `POST /reindex` cuts the wait short, or queues behind a run in progress.
 *
 * Across pods, a Postgres advisory lock keeps it to one indexer at a time. A pod that finds the
 * lock taken skips its run and records `job.run.skips{job.skip.reason=overrun}` — the one way
 * this chain can overrun, since another replica's run is not visible to its own timer.
 *
 * Each knowledge base is one `job.run.items` item: one KB failing does not fail the others,
 * and shows as an item failure inside a successful run.
 *
 * **A run stops when the pod does.** A first build takes ~25 minutes and the drain deadline is
 * seconds, so `$onDestroy` aborts the run (as does losing the connection that holds the lock):
 * the indexer stops between documents and embedding batches, and the knowledge base it was on
 * records `INTERRUPTED`, not a failure. Every step is idempotent; the next run carries on.
 *
 * **Scheduled runs are incremental only.** A first build and a large embedding backlog cost the
 * Ollama node ~25 minutes of saturated CPU and its loaded chat model, so they happen only when
 * someone asks (`POST /reindex`): a scheduled run skips a knowledge base that was never indexed
 * (no cursor and no successful run), and leaves a backlog above `indexer.maxScheduledEmbeddings` pending.
 */
@Service()
@Scope(ProviderScope.SINGLETON)
export class IndexingLoopService {
    private timer: NodeJS.Timeout | undefined;
    private running: Promise<void> | undefined;
    private pending: RunRequest | undefined;
    /** The scheduled timer is armed and has not fired yet. */
    private timerArmed = false;
    /** The scheduled timer fired while another run was in progress; it runs right after. */
    private scheduledDue = false;
    private abort: AbortController | undefined;
    private stopped = false;
    private readonly log: BaseLogger;

    public constructor(
        private readonly configService: ConfigService,
        private readonly indexer: IndexerService,
        private readonly postgres: PostgresService,
        private readonly knowledgeBases: KnowledgeBaseRepository,
        @Inject(Logger) logger: Logger
    ) {
        this.log = logger.child('INDEXER');
    }

    public get isRunning(): boolean {
        return CommonUtils.notUndefined(this.running);
    }

    public async $onReady(): Promise<void> {
        // A singleton can outlive an injector rebuild (tests); a new life starts unstopped.
        this.stopped = false;
        await this.restoreLastSuccess();

        const { enabled, initialDelayMs } = this.configService.config.indexer;

        if (enabled) {
            this.schedule(initialDelayMs);
        }
    }

    public async $onDestroy(): Promise<void> {
        this.stopped = true;
        clearTimeout(this.timer);
        this.timerArmed = false;
        this.scheduledDue = false;
        // An AbortError, so a GitHub or Ollama call it cancels is not retried.
        this.abort?.abort(new DOMException('The pod is shutting down.', 'AbortError'));
        await this.running;
    }

    /**
     * Starts a run now, or queues it behind the one in progress in this pod (requests queued
     * meanwhile are merged). Resolves once it is known which: `STARTED` when this pod took the
     * index lock, `SKIPPED` when another pod holds it (nothing runs), `QUEUED`. Rejects when the
     * lock cannot be asked for at all (the database is down).
     */
    public trigger(request: RunRequest): Promise<RunStart> {
        if (CommonUtils.notUndefined(this.running)) {
            this.pending = IndexingLoopService.merge(this.pending, request);

            return Promise.resolve(RunStart.Queued);
        }

        // The scheduled timer stays armed: a triggered run (a write, one knowledge base) must not
        // postpone the scheduled run of every knowledge base.
        return new Promise<RunStart>((resolve, reject) => {
            // Off the request's async context. Started inside it, the run — and every run the loop
            // schedules after it — would carry the request along, and with it the caller who asked.
            getAsyncStore().exit(() => {
                void this.start(request, { resolve, reject });
            });
        });
    }

    /** One run under the cross-pod lock. Exposed for tests; the loop and `trigger` call it. */
    public async run(request: RunRequest, listener?: StartListener): Promise<void> {
        const knowledgeBases = this.configService.config.knowledgeBases
            .filter((kb) => request.knowledgeBases.includes(kb.id));
        const shutdown = new AbortController();

        this.abort = shutdown;

        try {
            const locked = await this.postgres.withTryAdvisoryLock(LOCK_INDEX, (lockLost) => {
                listener?.resolve(RunStart.Started);

                return this.runLocked(request, knowledgeBases, AbortSignal.any([shutdown.signal, lockLost]));
            });

            if (!locked.acquired) {
                listener?.resolve(RunStart.Skipped);
                recordJobSkip({ name: JOB_INDEX_KNOWLEDGE_BASES, reason: JOB_SKIP_REASON_VALUE_OVERRUN });
                this.log.info('Another pod is indexing; this run is skipped.', { event: 'INDEXER_SKIPPED' });
            }
        } catch (error) {
            listener?.reject(error);
            throw error;
        } finally {
            if (this.abort === shutdown) {
                this.abort = undefined;
            }
        }
    }

    private runLocked(request: RunRequest, knowledgeBases: readonly KnowledgeBaseConfig[], signal: AbortSignal): Promise<void> {
        return runJob(
            {
                name: JOB_INDEX_KNOWLEDGE_BASES,
                tracer: INDEXER_TRACER_NAME,
                spanName: SPAN_INDEX_RUN,
                attributes: { [ATTR_KNOWLEDGE_BASE_FULL]: request.full }
            },
            async ({ recordItem }) => {
                for (const kb of knowledgeBases) {
                    if (signal.aborted) {
                        break;
                    }

                    if (!request.manual && !await this.isBuilt(kb.id)) {
                        this.log.warn('Knowledge base was never indexed; POST /reindex builds it.', {
                            event: 'INDEXER_NOT_BUILT',
                            knowledgeBase: kb.id
                        });
                        continue;
                    }

                    await this.knowledgeBases.recordRunStart(kb.id);

                    try {
                        const result = await this.indexer.index(kb, { full: request.full, manual: request.manual, signal });
                        const lastSuccess = await this.knowledgeBases.recordRunEnd(kb.id, RunOutcome.Success, null);

                        KnowledgeBaseTelemetry.recordIndexSuccess(kb.id, lastSuccess ?? new Date());
                        recordItem(JOB_OUTCOME_VALUE_SUCCESS);
                        this.log.info('Knowledge base indexed.', { event: 'INDEXER_RUN', knowledgeBase: kb.id, ...result });
                    } catch (error) {
                        if (signal.aborted) {
                            // Stopped, not failed: no item either way, and the next run carries on.
                            const reason = IndexingLoopService.messageOf(signal.reason);

                            this.log.info('Indexing a knowledge base was interrupted.', {
                                event: 'INDEXER_RUN_INTERRUPTED',
                                knowledgeBase: kb.id,
                                reason
                            });
                            await this.recordUnfinishedRun(kb.id, RunOutcome.Interrupted, reason);
                            break;
                        }

                        const message = IndexingLoopService.messageOf(error);

                        recordItem(JOB_OUTCOME_VALUE_FAILURE);
                        this.log.error('Indexing a knowledge base failed.', {
                            event: 'INDEXER_RUN_FAILED',
                            knowledgeBase: kb.id,
                            error: message
                        });
                        await this.recordUnfinishedRun(kb.id, RunOutcome.Failure, message);
                    }
                }
            }
        );
    }

    /**
     * Records a run that did not succeed. A failure to record it is logged, not thrown, so that the
     * other knowledge bases get their turn. Until the next run the status then shows no outcome.
     */
    private async recordUnfinishedRun(id: string, outcome: RunOutcome, reason: string): Promise<void> {
        try {
            await this.knowledgeBases.recordRunEnd(id, outcome, reason);
        } catch (error) {
            this.log.warn('The end of an indexing run could not be recorded.', {
                event: 'INDEXER_RUN_END_NOT_RECORDED',
                knowledgeBase: id,
                outcome,
                error: IndexingLoopService.messageOf(error)
            });
        }
    }

    private schedule(delayMs: number): void {
        if (this.stopped) {
            return;
        }

        clearTimeout(this.timer);
        this.timerArmed = true;
        this.timer = setTimeout(() => {
            this.timerArmed = false;

            if (CommonUtils.notUndefined(this.running)) {
                // Runs never overlap; the scheduled one follows the run in progress.
                this.scheduledDue = true;

                return;
            }

            void this.start(this.scheduledRequest());
        }, delayMs);
        // A pending timer must not keep a draining process alive.
        this.timer.unref();
    }

    private async start(request: RunRequest, listener?: StartListener): Promise<void> {
        this.running = this.run(request, listener).catch((error: unknown) => {
            // Reached only when the database itself fails (the lock or a run record);
            // per-KB failures are handled inside the run.
            this.log.error('Indexing run failed.', {
                event: 'INDEXER_RUN_FAILED',
                error: IndexingLoopService.messageOf(error)
            });
        });

        await this.running;
        this.running = undefined;

        if (this.stopped) {
            return;
        }

        const next = this.pending;

        this.pending = undefined;

        if (CommonUtils.notUndefined(next)) {
            await this.start(next);
        } else if (this.scheduledDue) {
            this.scheduledDue = false;
            await this.start(this.scheduledRequest());
        } else if (this.configService.config.indexer.enabled && !this.timerArmed) {
            this.schedule(this.configService.config.indexer.intervalMs);
        }
    }

    /**
     * Built once, by a run that moved the cursor or succeeded. Not "has a cursor": a migration may
     * clear the cursors to make the next run list everything (`1796688000000_document-links` did),
     * and a scheduled run with no cursor is a full listing, not a first build — unchanged documents
     * are not re-embedded, and a backlog above `indexer.maxScheduledEmbeddings` still waits.
     */
    private async isBuilt(id: string): Promise<boolean> {
        const [row] = await this.knowledgeBases.list([id]);

        return CommonUtils.notUndefined(row) && (CommonUtils.notNull(row.cursor) || CommonUtils.notNull(row.lastSuccessAt));
    }

    /** Seeds the last-success gauge from the database, so a restart does not read as stale. */
    private async restoreLastSuccess(): Promise<void> {
        try {
            for (const row of await this.knowledgeBases.list(this.allKnowledgeBases())) {
                if (CommonUtils.notNil(row.lastSuccessAt)) {
                    KnowledgeBaseTelemetry.recordIndexSuccess(row.id, row.lastSuccessAt);
                }
            }
        } catch (error) {
            this.log.warn('Could not read the last indexing runs.', {
                event: 'INDEXER_RESTORE_FAILED',
                error: IndexingLoopService.messageOf(error)
            });
        }
    }

    private scheduledRequest(): RunRequest {
        return { knowledgeBases: this.allKnowledgeBases(), full: false, manual: false };
    }

    private allKnowledgeBases(): string[] {
        return this.configService.config.knowledgeBases.map((kb) => kb.id);
    }

    private static messageOf(error: unknown): string {
        return error instanceof Error ? error.message : String(error);
    }

    private static merge(queued: RunRequest | undefined, request: RunRequest): RunRequest {
        return CommonUtils.isUndefined(queued)
            ? request
            : {
                knowledgeBases: [...new Set([...queued.knowledgeBases, ...request.knowledgeBases])],
                full: queued.full || request.full,
                manual: queued.manual || request.manual
            };
    }
}
