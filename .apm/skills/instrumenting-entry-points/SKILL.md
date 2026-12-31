---
name: instrumenting-entry-points
description: What this repository adds to `using-otel` when an app starts work by itself or calls a device - where the names go, why an identifier is a string attribute, which jobs to copy, and how a miIO device call is instrumented. Use when adding a background job, a poller, a timer, a protocol listener or a Ts.ED `$onInit` task to an app here, when touching a miot device call, its attributes or its metrics, or when spans show up in Tempo without a parent or log lines have no `trace_id`.
---

# Instrument an entry point

**Load the `using-otel` skill first.** It says which wrapper an entry point needs, when a job gets metrics, how to sample a
loop and how to test it. This skill holds only what is special in this repository.

| Read | When |
| --- | --- |
| [reference/miot-calls.md](reference/miot-calls.md) | You touch a miIO device call, its attributes or its metrics |

## What to copy

| For | Copy |
| --- | --- |
| A loop that arms itself again, sampled, with faults handled per item | `DevicePropertyPollerService` in `apis/miot-bridge-api` |
| A loop with a lock between pods, which records the runs it skipped | [`IndexingLoopService`](https://github.com/radoslavirha/knowledge-base-apps/blob/main/apis/knowledge-base-api/src/services/IndexingLoopService.ts) in the `knowledge-base-apps` repository |
| A call to a miot device | `withMiotCallSpan` in `apis/miot-bridge-api/src/otel/miotTracing.ts`, never `withClientSpan` |
| A spec that asserts spans and metrics | `DevicePropertyPollerService.spec.ts`, with the helpers in the app's `src/test/` |

- **Every name goes into the app's `src/otel/telemetry.ts`:** span names, attribute keys and `job.name` values.
- **An app's own attributes start with its prefix,** such as `miot.*`.
- **The rate of the traces is configurable,** and `0` means that every run is traced, as in `polling.traceIntervalMs`.

## Identifier attributes are strings, quantity attributes are numbers

| Kind | Type | Examples |
| --- | --- | --- |
| **Identifier**: a name for a thing | **string**, via `identifierAttribute()` | `miot.device.id`, `miot.siid`, `miot.piid`, `miot.aiid` |
| **Quantity**: a measurement of it | **number**, as it is | `miot.property.count`, `miot.poll.interval_ms`, `server.port` |

- **Why a string:** a Grafana table over a TraceQL `select()` crashes on a numeric attribute that only some of the matched
  spans carry (`Cannot read properties of undefined (reading '0')`). Strings that are just as sparse render fine.
- **In TraceQL** an identifier is filtered quoted (`span.miot.device.id = "1141132187"`), a quantity unquoted: a quantity in
  quotes matches nothing and gives no error.
- **`siid`, `piid` and `aiid` are identifiers** although they look like small ordinals: they are the coordinates a call is
  addressed to, and `siid + 1` names an unrelated service.
- **Pin the type in a test**, not just the value: `expect(typeof attributes['miot.device.id']).toBe('string')`.
