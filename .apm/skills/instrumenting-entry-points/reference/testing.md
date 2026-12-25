# Testing the telemetry of an entry point

Follow `packages/otel/src/jobTelemetry.spec.ts` and
`apis/miot-bridge-api/src/services/DevicePropertyPollerService.spec.ts`. Register a real tracer
provider with an `InMemorySpanExporter` through the package's `src/test/registerTracerProvider.ts`
*and* a real `MeterProvider` with a collect-on-demand `MetricReader` — the helpers read the
**global** providers, so hand-built ones would not prove the wiring. OpenTelemetry JS 3 dropped
`NodeTracerProvider#register()`; the helper sets the provider, an `AsyncLocalStorageContextManager`
and the W3C propagator itself. Without the context manager, nothing nests. Then assert:

```ts
// 1. the entry point is a root
expect(spanNamed(SPAN_POLL_TICK).parentSpanContext).toBeUndefined();

// 2. work raised underneath by something that knows nothing about you lands inside it
expect(spanNamed('mongodb.find').parentSpanContext?.spanId).toBe(spanNamed(SPAN_POLL_DEVICE).spanContext().spanId);

// 3. THE one that matters: a sampled-out run emits no span and still records its metrics
await start({ traceIntervalMs: 60_000 });
await ticks(4);
expect(spansNamed(SPAN_POLL_TICK)).toHaveLength(1);
expect(await runs('success')).toBeGreaterThanOrEqual(4);
```

Use a fresh `MeterProvider` per test: cumulative counters never go back down, so a shared one leaks
every previous test's increments into the next.
