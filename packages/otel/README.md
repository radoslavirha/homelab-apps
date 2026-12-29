---
type: component
component: "@radoslavirha/otel"
description: "OpenTelemetry for a Node.js service: start and shutdown of the SDK from configuration, span wrappers for work no instrumentation covers, metrics of scheduled jobs, and instruments that survive the start order."
tags: [observability, config]
---

# @radoslavirha/otel

Starts and stops the OpenTelemetry SDK of a service from its configuration, and gives code the spans and metrics that
the automatic instrumentations do not. It knows OpenTelemetry and nothing else: no Ts.ED, no express, no client of any
transport.

Requests in and out over Node's `http` and `https` get their spans once the SDK runs, calls with `fetch` do not. Which
wrapper an entry point needs, how to choose a metric and how to sample a loop: the `instrumenting-entry-points` skill.

## 🚀 Quick Reference for AI Agents

**1. Start it before anything else,** in a file of its own that Node loads with `--import`. A module loaded before the
SDK starts is not instrumented:

```ts
// src/otel/instrument.ts, for `node --import ./dist/otel/instrument.js dist/index.js`
import { openTelemetry } from '@radoslavirha/otel';

openTelemetry.init({ otel: config.otel, service, version });
```

**2. Stop it last.** `await openTelemetry.shutdown()` goes after the platform has stopped, so that the spans of the last
requests are sent too. It never throws and gives up after `DEFAULT_OTEL_SHUTDOWN_MS`, which counts against the time that
the container has to stop.

**3. Wrap the work that no instrumentation sees:**

```ts
import { runJob, withClientSpan, withEntryPointSpan } from '@radoslavirha/otel';

// Work the process schedules for itself (timer, cron, startup task): a trace of its own and the job.* metrics
await runJob({ name: JOB_IMPORT, tracer: IMPORT_TRACER }, async ({ recordItem }) => { … });

// Work that arrives (datagram, queue message): a trace of its own, no job.* metrics
await withEntryPointSpan({ name: 'process order', tracer: QUEUE_TRACER, kind: SpanKind.CONSUMER }, () => …);

// A call out that has no instrumentation (datagram, `fetch`): a span below the current one
await withClientSpan({ name: 'read meter', tracer: METER_TRACER }, () => …);
```

**4. Keep own instruments in `MeterInstruments`.** One that a module constant or a static field holds directly records
nothing for good when it is created before the SDK starts:

```ts
import { MeterInstruments } from '@radoslavirha/otel';

const orderInstruments = new MeterInstruments('orders', (meter) => ({
    placed: meter.createCounter('orders.placed', { unit: '{order}' })
}));

orderInstruments.get().placed.add(1);
```

The app installs `@opentelemetry/api`. It is a peer, because spans and metrics meet in one copy per process.

## Configuration

`OtelConfigSchema` describes every key, and from there the `CONFIGURATION.md` of each app. What does not show there:

- **An address without a path stops the app at boot,** because the exporters add none: they would send to `/`, where a
  collector does not listen, and lose everything without an error. So a collector that does listen on `/` cannot be
  configured.
- **A signal without `enabled: true` is off,** and its address is not checked.
- **`OTEL_*` variables do not turn a signal on.** Only the configuration does.
- **All instrumentations run as soon as one signal is on.** With metrics alone, HTTP requests are still counted.

## Where each signal goes

| Signal | Way out |
|---|---|
| Traces, metrics | OTLP over HTTP to the address of the signal |
| Logs | JSON on stdout, collected from there. The winston instrumentation writes `trace_id` and `span_id` of the active span into each line, so a line without them means a missing span, not a fault in the logging |
| Host and node metrics | Not collected, because whatever runs the containers measures them already |

`logs.enabled: true` also sends log records over OTLP, for debugging. Every line then arrives twice where stdout is
collected as well.

Requests to `/health`, `/healthz` and what is below them leave neither spans nor HTTP metrics: probes are many, fast
and all alike, and would hide the real traffic in every percentile.

## Dependency policy — do not add dependencies to this package

A new runtime dependency needs a reason strong enough to write down. Using what is declared already needs none.

- **It loads before the app.** A dependency that throws at import, or has a side effect there, ends the process before
  there is an app to report it.
- **It is in every hot path.** The wrappers are around the work itself, on every request, tick and message.
- **A fault hides itself.** The traces, metrics and log lines that would lead to it are what is missing.

Pass an instrumentation in from the app instead. The dependency then stays in the `package.json` of the app:

```ts
import { MongooseInstrumentation } from '@opentelemetry/instrumentation-mongoose';

openTelemetry.init({ otel: config.otel, service, version, extraInstrumentations: [new MongooseInstrumentation()] });
```

The same holds for helpers. `withMqttPublishSpan` and `withMqttConsumeSpan` take the user properties of a message as plain
data and not a message of an MQTT client, so there is no dependency on one.

## Testing

Without a started SDK every wrapper runs its function and records nothing, so specs of an app need no setup. The specs of
this package need no collector.
