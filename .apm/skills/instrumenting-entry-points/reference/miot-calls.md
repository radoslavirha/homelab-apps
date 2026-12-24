# Instrumenting a miot device call

`withMiotCallSpan` from `src/otel/miotTracing.ts` is `runJob`'s counterpart for outbound device
traffic: one call emits the CLIENT span **and** the metrics. Reach for it instead of
`withClientSpan` for anything that talks miIO.

## miIO is JSON-RPC, so use the RPC conventions

`{ id, method, params }` out, `{ id, result | error }` back. Nothing here needs a `miot.error_code`.

| Attribute | Value | Notes |
| --- | --- | --- |
| `rpc.system.name` | `jsonrpc` | `rpc.system` is **deprecated** in its favour |
| `rpc.method` | `get_properties` \| `set_properties` \| `action` \| `handshake` | fully qualified; `rpc.service` is deprecated and folded in |
| `rpc.response.status_code` | the miIO code **as a string**, e.g. `"-4004"` | `rpc.jsonrpc.error_code` is deprecated in its favour. Also the `code` of an action the device accepted |
| `error.type` | `timeout` \| `device_error` \| `transport_error` \| `rejected_locally` | stable semconv; **absent on success**, never `ok` |
| span status description | the error message | `rpc.jsonrpc.error_message` is deprecated in its favour |
| `miot.property.source` | `spec` \| `override` | single-property calls only |
| `miot.stamp.refreshed` | boolean | set when the failure survived a stamp-refresh retry |
| `miot.action.result` | the action's `result`, as JSON | successful actions only; the one record of an action acknowledged and not performed |

Not emitted, deliberately: `jsonrpc.protocol.version` (a miIO packet carries no `jsonrpc` member —
asserting `"2.0"` would be a fabrication) and `jsonrpc.request.id` (minted inside `OutgoingPacket`
and never surfaced; an attribute present only on failures is worse than none). `network.transport`
is kept even though the RPC conventions dropped it, because UDP is what makes a failure ten seconds
of silence.

## The outcome taxonomy lives in `error.type`

Four members, exhaustive, and no `ok` — semconv says not to set `error.type` on success, so
`error_type=""` is the success series. `stamp_retry_exhausted` is **not** a member: every such
failure is also a timeout, a device error or a transport error, and promoting it would erase the
code on exactly the calls where it matters. Orthogonal facts get their own attribute.

## The metric set

| Metric | Instrument | Unit | Attributes |
| --- | --- | --- | --- |
| `miot.client.call.duration` | Histogram | `s` | `rpc.method`, `error.type` |
| `miot.property.rejections` | Counter | `{rejection}` | `rpc.method`, `rpc.response.status_code`, `miot.property.source` |

- **Why not `rpc.client.call.duration`.** The RPC client metric conventions make `server.address`
  **required**, and that is one LAN address per physical device — the per-device cardinality this
  repo already refuses on `job.*`. Emitting the reserved name without a required attribute is a
  non-conformant metric under a name tools assume is conformant. Same reasoning as `job.*` vs
  `faas.*`; the shape is identical, so it converges by rename if the constraint ever lifts.
- **Buckets are the semconv RPC set extended past 10s** (`MIOT_CALL_DURATION_BUCKETS`). 10s is not
  a tail here, it is `MIOT_TIMEOUT_MS` exactly, and the stamp-refresh retry doubles it.
- **`rpc.response.status_code` is on the counter, not the histogram.** Nobody asks how long a
  `-4004` took; putting ~15 codes on a 16-bucket histogram buys nothing the counter does not give
  for one series per code.
- **`miot.property.source` is on the counter only.** A bulk read mixes provenances, so a call has
  no honest single value, and an attribute present on some series and absent on others makes every
  `sum by` over it lie.
- **`rpc.method` is on both.** Four static values; reads, writes and actions have different latency
  and failure profiles, and read-vs-write refusal is the signature of an override with the wrong
  `access`.
- **Never** `miot.device.id`, `miot.siid`, `miot.piid` or `server.address` on either.

## A successful call can still be full of refusals

A bulk `get_properties` returns a per-property `code` per item. The RPC call succeeds, the span is
green, the poller's `job.run.items` says `success` — and `-4004` for three of twelve properties is
invisible. `DeviceCommandService.reportRejectedProperties` is what surfaces those: the counter, the
`miot.property.rejected` key list on the span, and one structured log line each.

## Provenance is decided in the mapper or not at all

`SimplifiedMiotSpecV2Mapper` maps the published spec first and lets overrides `set()` over it, so
an override that reuses a published key **replaces** it and the merged map keeps no record. That is
why `MiotProperty.source` is stamped at insertion: re-deriving it later from the override list gets
a replaced published property wrong.

## Why the span is opened in the app

`packages/miot-device` deliberately has **no** OpenTelemetry dependency — it takes an injected
logger only. Instrument it from the app at the last point that still knows which device is being
addressed, which is why `withMiotCallSpan` lives in the app and not in the package.
