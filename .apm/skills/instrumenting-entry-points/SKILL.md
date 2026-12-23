---
name: instrumenting-entry-points
description: Instrument anything that starts work in an app — a poller, cron, timer, socket listener, queue consumer, startup task — with a root span and, when it is scheduled work, the reusable `job.*` metrics. Also covers outbound calls to a device or API. Use when adding a background job, a protocol listener, a `setInterval`/`setTimeout` loop, a Ts.ED `$onInit` task, or when spans show up in Tempo as parentless single-span traces, or when log lines have no `trace_id`, or when you need to answer "is this job healthy" without opening Tempo.
---

# Instrument an Entry Point

Every unit of work in these apps starts at an **entry point**. Two separate obligations:

1. **Every entry point gets a root span.** Without one, each auto-instrumented call underneath (Mongo, HTTP) starts a
   **parentless trace of its own**, which makes Tempo search unusable, and every log line written underneath has **no
   `trace_id`**, because `WinstonInstrumentation` reads it off the active span. A log with no trace context is a missing
   span, never a logging bug.
2. **Scheduled work also gets metrics.** One run of a cron is like any other, so *is it running, how long does it take,
   does it fail* must be answerable without Tempo. **Traces are sampled, metrics are not**: `runJob` emits both from one
   call, and a sampled-out run still records its duration and outcome. Never call a metric API directly in a job.

| Read | When |
| --- | --- |
| [reference/job-metrics.md](reference/job-metrics.md) | You add an instrument or attribute, write a panel or alert on `job.*`, or build a fixed-rate job |
| [reference/miot-calls.md](reference/miot-calls.md) | You touch a miIO device call, its attributes or its metrics |
| [reference/testing.md](reference/testing.md) | You write the spec |

## What already has one

| Entry point | Span from | Job metrics? |
| --- | --- | --- |
| Inbound HTTP | `HttpInstrumentation` + `ExpressInstrumentation` | No: `http.server.request.duration` already |
| Inbound / outbound MQTT | `withMqttConsumeSpan` / `withMqttPublishSpan` | No: not a job |
| Mongo queries | `MongooseInstrumentation` | No, but it needs a parent |
| Any other inbound message (queue, socket) | `withEntryPointSpan`, CONSUMER kind | **No**: request traffic, not a job |
| **Timers, pollers, crons, startup tasks** | `runJob` | **Yes** |
| **miot device calls** | `withMiotCallSpan` | **Yes**: `miot.*` |
| **Other outbound calls over an uninstrumented protocol** (raw `dgram`, `fetch`) | `withClientSpan` | No |

A job is work **this process schedules for itself**. Inbound request traffic is not, however it arrives: its rate is set
by the client, and filing it under `job.*` would wreck every "is my cron running" panel. If it ever needs a metric, that
is a `messaging.*` duration.

## The helpers

All from `@radoslavirha/otel`, except `withMiotCallSpan`, which is in `apis/miot-bridge-api/src/otel/miotTracing.ts`.

```ts
import { runJob, recordJobSkip, withEntryPointSpan, withClientSpan, recordSpanError } from '@radoslavirha/otel';

// scheduled work → span AND metrics, one call
await runJob(
    {
        name: JOB_POLL_DEVICE_PROPERTIES,     // job.name — bounded, static, snake_case
        tracer: POLLER_TRACER_NAME,
        spanName: SPAN_POLL_TICK,             // optional; defaults to `name`
        attributes: { … },                    // span only — never reaches a metric
        suppressTrace: !this.shouldTrace()    // trace sampling; metrics record regardless
    },
    async ({ span, recordItem }) => {
        for (const device of due) recordItem(await this.poll(device));
    }
);

// a run that did not happen — no duration to record, so it cannot live in the histogram
recordJobSkip({ name: JOB_POLL_DEVICE_PROPERTIES, reason: 'nothing_due' });

// an entry point that is NOT a job (queue message, socket) → span only
await withEntryPointSpan({ name: SPAN_QUEUE_MESSAGE, tracer: QUEUE_TRACER_NAME, kind: SpanKind.CONSUMER }, (span) => …);

// outbound call to a socket / API → nested, never a root
await withClientSpan({ name: SPAN_SOMETHING, tracer: SOME_TRACER_NAME }, () => …);

// a miot device call → CLIENT span AND `miot.client.call.duration`, one call
await withMiotCallSpan({ method: MIOT_METHOD_GET_PROPERTIES, device, propertySource }, () => …);
```

`runJob` and `withEntryPointSpan` force `root: true` unless you pass a `parent`. Use them rather than `withSpan`: a
`setTimeout` callback inherits the context that scheduled it, so a loop that reschedules itself inside its own span
grows one unbounded trace.

## Checklist for a new background job or listener

1. **Wrap the whole unit of work**, reply included. Wrapping only the parse, or only the command, leaves the rest of the
   journey in a separate trace.
2. **Decide job or not a job.** A job gets `runJob`; inbound traffic gets `withEntryPointSpan`.
3. **Pick the span kind deliberately.** `INTERNAL` for a timer, `CONSUMER` for something that arrived from outside the
   process, `CLIENT` for an outbound call. `SERVER` is HTTP's.
4. **Add every name to the app's `src/otel/telemetry.ts`**, never inline strings: span names, attribute keys and
   `job.name` values alike. They are a query contract, and a mistyped attribute key is invisible rather than broken.
5. **Keep span names and `job.name` low cardinality.** `poll device`, not `poll device 442`. Each `job.name` is a
   permanent Prometheus series on every instrument, so never derive one from data.
6. **Use semconv attribute names where one exists** (`server.address`, `network.transport`, `messaging.*`) and namespace
   app attributes under the app's own prefix, such as `miot.*`.
7. **Identifiers are strings, quantities are numbers.** See below; it is not cosmetic.
8. **Record handled faults.** On the span with `recordSpanError(span, …)`; in metrics with `recordItem('failure')`. A path
   that answers `error: …` instead of throwing never reaches the wrapper's error handling, so both would look clean. A
   poller that catches faults per item reports `success` for every run, even with every device dead.
9. **Record a run that did not happen** with `recordJobSkip`, or an idle job looks the same as a dead one. `overrun` is
   only for a fixed-rate job: a loop that re-arms its own `setTimeout` after the work cannot overrun.
10. **Sample the trace if it is high frequency.** Never sample the metric.
11. **Assert span and metrics in a test.**

## Identifier attributes are strings, quantity attributes are numbers

**This is a rule of this repository**: no semantic convention covers the app attributes.

| Kind | Type | Examples |
| --- | --- | --- |
| **Identifier**: a name for a thing | **string**, via `identifierAttribute()` | `miot.device.id`, `miot.siid`, `miot.piid`, `miot.aiid` |
| **Quantity**: a measurement of it | **number**, as-is | `miot.property.count`, `miot.poll.interval_ms`, `server.port`, `http.response.status_code` |

```ts
import { ATTR_MIOT_DEVICE_ID, identifierAttribute } from '../otel/telemetry.js';

attributes: {
    [ATTR_MIOT_DEVICE_ID]: identifierAttribute(device.deviceId),   // 1141132187 → "1141132187"
    [ATTR_MIOT_PROPERTY_COUNT]: props.length                        // stays a number
}
```

- **Why a string:** a Grafana table over a TraceQL `select()` crashes on a numeric attribute that only some of the matched
  spans carry (`Cannot read properties of undefined (reading '0')`). Strings that are just as sparse render fine.
- **In TraceQL** an identifier is filtered quoted (`span.miot.device.id = "1141132187"`), a quantity unquoted: a quantity in
  quotes matches nothing and gives no error.
- **`siid`, `piid` and `aiid` are identifiers** although they look like small ordinals: they are the coordinates a call is
  addressed to, and `siid + 1` names an unrelated service.
- **Quantities stay numeric:** they are aggregated, and semconv requires integers for several of them.
- **Pin the type in a test**, not just the value: `expect(typeof attributes['miot.device.id']).toBe('string')`.

## Sampling a loop that never stops

At a 5s interval an always-on root span is about 17k identical traces a day. Decide per run and pass `suppressTrace`:

```ts
await runJob({ …, suppressTrace: !this.shouldTrace(due, Date.now()) }, async () => { … });
```

- `suppressTrace` is **not** the same as skipping the wrapper. Without a span and without suppression the Mongo and UDP
  calls underneath each start a trace of their own again.
- **Do not sample on time alone.** `DevicePropertyPollerService.shouldTrace` traces at most one tick per
  `polling.traceIntervalMs`, *and* always a tick that polls a device already failing. Copy that shape.
- **Open no span when there is no work**, but still call `recordJobSkip`.
- The price: whatever a suppressed run causes is untraced too, such as a message it publishes.
- Make the rate configurable and document `0` as "trace everything".

## Verifying it

[reference/testing.md](reference/testing.md) has the setup and the assertions. Three things must hold: the entry point's
span has no parent, work raised underneath lands inside it, and a sampled-out run still records its metrics.
