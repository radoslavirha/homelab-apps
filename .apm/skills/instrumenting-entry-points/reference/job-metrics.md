# The `job.*` metrics

Read this before you add an instrument or an attribute, write a panel or alert on `job.*`, or build a fixed-rate job.

## The metric set

Three instruments, and three is the whole set. `job.*` is a **namespace of this repository**: see *Why `job.*`* below.

| Metric | Instrument | Unit | Attributes |
| --- | --- | --- | --- |
| `job.run.duration` | Histogram | `s` | `job.name`, `job.run.outcome` = `success` \| `failure` |
| `job.run.skips` | Counter | `{skip}` | `job.name`, `job.skip.reason` = `nothing_due` \| `overrun` |
| `job.run.items` | Counter | `{item}` | `job.name`, `job.item.outcome` = `success` \| `failure` |

- **No separate executions counter.** A histogram's `count` series already gives the run rate and
  the `job.run.outcome` split gives the failure rate. A second instrument would be the same
  information twice, free to drift apart.
- **`job.run.items` is not optional decoration.** A job that catches per-item faults and keeps
  going — the normal shape for a poller — reports `success` for every run it ever makes. Run
  outcome alone would call the job healthy with every device dead. If your job simply throws on the
  first fault, skip it; the run outcome already says so.
- **`job.run.skips` is what separates "idle" from "dead".** When every item is in back-off the
  duration histogram stops moving entirely, and only this counter still ticks over.

### Rules these follow

- Hierarchical `{area}.{metric_name}`, shaped after `cicd.pipeline.run.duration`.
- **Units live in instrument metadata, never in the name.** No `_seconds`, no `_total`.
- Durations in **seconds**, per semconv.
- Counter names are plural nouns with a `{curly}` non-unit, matching `faas.timeouts` /
  `cicd.pipeline.run.errors`.
- **Aggregation over all attributes must be meaningful.** It is, for all three: dropping
  `job.run.outcome` gives total runs and their overall latency; dropping `job.name` gives all
  background work in the service, the same way `http.server.request.duration` aggregates across
  routes. This is also why the startup subscription load records *no* items — its "items" are an
  inventory snapshot, and summing an inventory into a throughput counter would make
  `job.run.items` mean two different things depending on which series you look at.
- **An app's own instruments live in `MeterInstruments`** of `@radoslavirha/otel`, never directly in a module constant or
  a static field: one created before the SDK starts records nothing for good.
- **Bucket boundaries are set explicitly** (`JOB_RUN_DURATION_BUCKETS`, 10ms–5min). The SDK default
  is built for milliseconds and tops out at 10000; against sub-second jobs every quantile reads 0.

### Cardinality

`job.name` **must be a bounded, static set** — one value per job, chosen at author time, declared
as a constant in `src/otel/telemetry.ts`. Never a device id, topic, tenant or anything derived from
data: each value is a permanent Prometheus series on all three instruments. `runJob` deliberately
does not copy span `attributes` onto metrics, so a call site cannot do this by accident.

One `job.name` costs about 30 series per pod: two outcomes, each with every bucket, the sum and the count.

### Why `job.*` and not `faas.*`

OpenTelemetry has **no** convention for a generic in-process scheduled job. Both neighbours were
considered and rejected:

- **`faas.invocations` / `faas.invoke_duration`** describe a Function-as-a-Service invocation.
  Adopting them claims FaaS semantics this process does not have — the conventions require
  `faas.trigger`, `faas.name`, `faas.invoked_provider`, none of which have an honest value for a
  `setTimeout` — and would collide with real Lambda/Cloud Run data in the same Prometheus,
  corrupting both. `faas.invoke_duration` is also a name the current spec would no longer mint
  (`{operation}.duration` says `faas.invoke.duration`); it is frozen for compatibility, and a
  grandfathered shape is a poor model for a new one.
- **`cicd.pipeline.run.*`** is closest in *shape*, and the `.run.duration`-grouped-by-result idea is
  borrowed from it wholesale — but its entity is a CI pipeline with `cicd.pipeline.name` and
  `cicd.pipeline.run.id`, which an in-process timer is not.

If OpenTelemetry ever standardises one, the `.run.duration` shape means renaming, not redesigning.

## Scheduler shape decides which metrics are meaningful

Check which one you are writing **before** picking metrics — the two fail in completely different
ways.

| | **Self-rescheduling chain** | **Fixed rate** |
| --- | --- | --- |
| Code | `setTimeout` re-armed in a `finally`, after the work | `setInterval`, or an external scheduler |
| Concurrent runs | Impossible — one timer armed at a time | Possible |
| `job.skip.reason=overrun` | **Never emit it.** The series can only read zero | Emit it — this is the blind spot |
| Effective period | `interval + run duration`, so it silently runs **late** | `interval`, and it **skips** instead |
| Drift visible via | Run rate (below) | The overrun counter |

`DevicePropertyPollerService` is the first kind. Its `_ticking` guard is unreachable and
deliberately left uninstrumented — do not "fix" it by adding a counter there.

**Drift gets no metric of its own.** The gap between intended and actual start is undefined for a
self-rescheduling chain: interval-after-completion *is* the intent, so there is no missed deadline
to be late against. The observable the operator actually wants is the effective period, and the
existing instruments already give it — total timer fires per second is the run rate plus the skip
rate:

```promql
1 / (
  sum(rate(job_run_duration_seconds_count{job_name="poll_device_properties"}[5m]))
+ sum(rate(job_run_skips_total{job_name="poll_device_properties"}[5m]))
)
```

Compare that against the configured `intervalMs`. If you write a genuinely fixed-rate job, a
`job.run.delay` histogram becomes meaningful, because then a deadline exists — add it then, not
before.
