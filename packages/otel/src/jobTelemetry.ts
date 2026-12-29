import type { Attributes, Span } from '@opentelemetry/api';
import { MeterInstruments } from './MeterInstruments.js';
import { isPromiseLike, withEntryPointSpan } from './spanTracing.js';

/**
 * Telemetry for **scheduled and background work**: a timer tick, a startup task, a cron. One call
 * emits the span *and* the metrics.
 *
 * ### Why metrics are the primary signal here, not traces
 *
 * A job does the same thing on every tick, and a fault that recurs shows up in any of them. What an
 * operator needs is *"is this job running, how long does it take, and is it failing"*, answerable at
 * a glance and always on. That is a metrics question.
 *
 * Traces stay for structure and the occasional deep dive, which is why they are head-sampled at
 * the call site. **Sampling must never reach the metrics**: {@link JobRunOptions.suppressTrace}
 * drops the span and the whole subtree underneath it, and records the duration and outcome
 * anyway.
 *
 * ### Naming: why `job.*` and not `faas.*`
 *
 * OpenTelemetry has **no** convention for a generic in-process scheduled job. The two nearest
 * neighbours do not fit:
 *
 * - **`faas.invocations` / `faas.invoke_duration`** describe a Function-as-a-Service invocation. The
 *   conventions require `faas.trigger`, `faas.name` and `faas.invoked_provider`, none of which have
 *   an honest value for a `setTimeout`, and the data would mix with that of real functions in the
 *   same metrics store.
 * - **`cicd.pipeline.run.*`** describes a CI pipeline with a name and a run id, which an in-process
 *   timer is not. Its shape fits: `job.run.duration` with the outcome as an attribute is that of
 *   `cicd.pipeline.run.duration`, so a later standard is cheap to adopt.
 *
 * So `job.*` is a namespace of this package's own, built to the general metric conventions
 * (hierarchical `{area}.{name}`, no units in the name, durations in seconds, plural noun for a
 * counter of countable things).
 *
 * ### What is a job, and what is not
 *
 * A job is work **this process schedules for itself**: a timer, a startup task, a queue drain on a
 * cadence. Inbound traffic is not a job, however it arrives: a message is a client asking this
 * service to do something, and its rate is set by that client. Under `job.*` it would falsify every
 * panel that reads a run rate off these instruments. The honest shape for it is a consumer or
 * `messaging.*` duration.
 */

/** Instrumentation scope for every job metric. */
export const JOB_METER_NAME = 'job';

/**
 * Duration of one job run, in **seconds**. Histogram.
 *
 * Its `count` series is the run rate and its `job.run.outcome` split is the failure rate, so there
 * is **no separate counter of executions**.
 */
export const METRIC_JOB_RUN_DURATION = 'job.run.duration';

/**
 * Runs that did not happen. Counter.
 *
 * These have no duration, so they cannot live in the histogram — and they must be counted
 * somewhere, or a job whose every tick is skipped is indistinguishable from a job that is dead.
 */
export const METRIC_JOB_RUN_SKIPS = 'job.run.skips';

/**
 * Items handled inside job runs. Counter.
 *
 * Not redundant with the run histogram: a job that catches faults per item and keeps going, the
 * normal shape for a poller, reports `success` for every run, so the outcome of the run alone would
 * call a job healthy while every one of its items fails.
 */
export const METRIC_JOB_RUN_ITEMS = 'job.run.items';

/**
 * Job identity. **Must be a bounded, static set**: one value per job, chosen when it is written.
 * Never an id, a topic or anything else from data, because every value here multiplies the series
 * count of all three instruments.
 */
export const ATTR_JOB_NAME = 'job.name';

/** Whether the run itself completed or threw. */
export const ATTR_JOB_RUN_OUTCOME = 'job.run.outcome';

/** Why a run did not happen. */
export const ATTR_JOB_SKIP_REASON = 'job.skip.reason';

/** Whether one item inside a run was handled or faulted. */
export const ATTR_JOB_ITEM_OUTCOME = 'job.item.outcome';

export const JOB_OUTCOME_VALUE_SUCCESS = 'success';
export const JOB_OUTCOME_VALUE_FAILURE = 'failure';

/** Values of {@link ATTR_JOB_RUN_OUTCOME} and {@link ATTR_JOB_ITEM_OUTCOME}. */
export type JobOutcome = typeof JOB_OUTCOME_VALUE_SUCCESS | typeof JOB_OUTCOME_VALUE_FAILURE;

/** The schedule fired and there was no work to do. Proof of life for an idle job. */
export const JOB_SKIP_REASON_VALUE_NOTHING_DUE = 'nothing_due';

/**
 * The schedule fired while the previous run was still going, so this one was dropped.
 *
 * Only reachable for a **fixed-rate** job (`setInterval`, or an external scheduler). A
 * self-rescheduling chain, a `setTimeout` armed again in a `finally` after the work, has one timer at
 * a time and *cannot* overrun; it runs late instead.
 */
export const JOB_SKIP_REASON_VALUE_OVERRUN = 'overrun';

/** Values of {@link ATTR_JOB_SKIP_REASON}. */
export type JobSkipReason = typeof JOB_SKIP_REASON_VALUE_NOTHING_DUE | typeof JOB_SKIP_REASON_VALUE_OVERRUN;

/**
 * Bucket boundaries for {@link METRIC_JOB_RUN_DURATION}, in seconds.
 *
 * The SDK default (`[0, 5, 10, 25, 50, …, 10000]`) is built for milliseconds: a job that finishes
 * within seconds would land in its first bucket, and every quantile would read the same. These span
 * 10 ms to 5 minutes, a fast tick to a slow cron, with most of the resolution below 10 s.
 */
export const JOB_RUN_DURATION_BUCKETS: readonly number[] = [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10, 30, 60, 300];

export interface JobRunOptions {
    /**
     * The `job.name` attribute — a bounded, static identifier, `snake_case` by convention.
     * Also the default span name.
     */
    readonly name: string;
    /** Instrumentation scope for the span, named after the thing being run. */
    readonly tracer: string;
    /** Span name, when it should read differently from {@link name}. Must be low cardinality. */
    readonly spanName?: string;
    /**
     * Span attributes. **Span only**: metric attributes are fixed by this module on purpose, so
     * no call site can put an id on a metric and multiply its series count.
     */
    readonly attributes?: Attributes;
    /**
     * Head-sampling for the trace: `true` runs the job with tracing suppressed, emitting no span
     * and dropping every auto-instrumented span underneath instead of orphaning them.
     *
     * **Metrics are recorded either way.** That pairing is the entire point of this helper.
     */
    readonly suppressTrace?: boolean;
}

/** Handle passed to the job body. */
export interface JobRunContext {
    /** The run's span. Non-recording when the run is sampled out. */
    readonly span: Span;
    /**
     * Records `count` items handled with the given outcome.
     *
     * Call it for work the job does **per item and handles per item**, where one item can fail
     * without failing the run. A job that throws on the first fault does not need this: its run
     * outcome already says so.
     */
    recordItem: (outcome: JobOutcome, count?: number) => void;
}

/**
 * Runs a scheduled job, emitting its span and its metrics from one call.
 *
 * The span is an entry point — a root, because a `setTimeout` callback inherits the context that
 * scheduled it and a self-rescheduling loop would otherwise chain every future tick onto the first
 * one and grow a single unbounded trace.
 *
 * Errors are recorded as `job.run.outcome=failure` and rethrown: instrumentation never swallows a
 * failure. Sync and async bodies are both handled — the duration covers the whole settlement.
 *
 * @example
 * await runJob(
 *     { name: JOB_IMPORT_ORDERS, tracer: IMPORT_TRACER, suppressTrace: !traced },
 *     async ({ recordItem }) => {
 *         for (const order of due) recordItem(await this.import(order));
 *     }
 * );
 */
export function runJob<T>(options: JobRunOptions, fn: (run: JobRunContext) => T): T {
    const startedAt = performance.now();

    return withEntryPointSpan(
        {
            name: options.spanName ?? options.name,
            tracer: options.tracer,
            attributes: options.attributes,
            suppress: options.suppressTrace
        },
        (span) => recordOnSettle(options.name, startedAt, span, fn)
    );
}

/**
 * Records a run that did not happen.
 *
 * No span, because nothing ran, and no log line either, because a skip that repeats every tick would
 * be the loudest thing in the log while saying nothing the counter does not. The counter *is* the
 * signal: `nothing_due` going up is how an idle job proves that it is alive.
 */
export function recordJobSkip(options: { readonly name: string; readonly reason: JobSkipReason }): void {
    jobInstruments.get().skips.add(1, {
        [ATTR_JOB_NAME]: options.name,
        [ATTR_JOB_SKIP_REASON]: options.reason
    });
}

const jobInstruments = new MeterInstruments(JOB_METER_NAME, (meter) => ({
    duration: meter.createHistogram(METRIC_JOB_RUN_DURATION, {
        description: 'Duration of one run of a scheduled job.',
        unit: 's',
        advice: { explicitBucketBoundaries: [...JOB_RUN_DURATION_BUCKETS] }
    }),
    skips: meter.createCounter(METRIC_JOB_RUN_SKIPS, {
        description: 'Scheduled job runs that did not execute.',
        unit: '{skip}'
    }),
    items: meter.createCounter(METRIC_JOB_RUN_ITEMS, {
        description: 'Items handled inside scheduled job runs.',
        unit: '{item}'
    })
}));

function recordOnSettle<T>(name: string, startedAt: number, span: Span, fn: (run: JobRunContext) => T): T {
    const run: JobRunContext = {
        span,
        recordItem: (outcome, count = 1) =>
            jobInstruments.get().items.add(count, { [ATTR_JOB_NAME]: name, [ATTR_JOB_ITEM_OUTCOME]: outcome })
    };

    let result: T;

    try {
        result = fn(run);
    } catch (error) {
        recordRun(name, startedAt, JOB_OUTCOME_VALUE_FAILURE);
        throw error;
    }

    if (!isPromiseLike(result)) {
        recordRun(name, startedAt, JOB_OUTCOME_VALUE_SUCCESS);
        return result;
    }

    return result.then(
        (value) => {
            recordRun(name, startedAt, JOB_OUTCOME_VALUE_SUCCESS);
            return value;
        },
        (error: unknown) => {
            recordRun(name, startedAt, JOB_OUTCOME_VALUE_FAILURE);
            throw error;
        }
    ) as T;
}

function recordRun(name: string, startedAt: number, outcome: JobOutcome): void {
    jobInstruments.get().duration.record((performance.now() - startedAt) / 1_000, {
        [ATTR_JOB_NAME]: name,
        [ATTR_JOB_RUN_OUTCOME]: outcome
    });
}
