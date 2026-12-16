---
type: reference
description: "Current overview of every app and shared package: purpose, auth, telemetry routing, how they communicate and what they depend on."
tags: [auth, observability, health, iot, knowledge-base, authentik, mqtt, mongodb, postgres, ollama, github, openknowledge, miot, loxone]
---

# Homelab Apps — Knowledge Base

> Maintained by `/updating-docs` skill. Last updated: 2026-12-14.

pnpm monorepo of small independent Node.js APIs and UIs (Ts.ED, TypeScript ESM).

## Apps

| Name | Type | Purpose |
|------|------|---------|
| `interactive-map-feeder-api` | API | Fetches ČHMÚ precipitation radar, composites image layers, serves city LED RGB values for LaskaKit IoT map |
| `knowledge-base-api` | API | Indexes knowledge bases from pluggable sources (git via a GitHub App or a token first) into Postgres + pgvector, serves hybrid (full-text + vector) search over an internal REST API, hands out the skills a knowledge base keeps in its optional `skillsPath` folder, and commits documents under each knowledge base's content root back to a writable source, refusing frontmatter that breaks the knowledge base's own schemas (`.ok/config.yml`). Serves a knowledge base only when its source declares an id in `kb.yaml`. The settings that describe the content (content and mirror roots, content type, layout, conventions file, excludes, extensions, documents whose links are skipped) come from the repository (`kb.yaml`, `.ok/config.yml`), with the API config as fallback |
| `knowledge-base-ui` | UI | Link graph of the knowledge bases `knowledge-base-api` serves: filters by knowledge base and by the documents' metadata and computed fields, neighbourhood view, and opening a document in OpenKnowledge or on GitHub. Only reads. Production on server1. Overview of the three knowledge-base apps: [knowledge-base.md](./knowledge-base.md) |
| `knowledge-base-mcp` | MCP | MCP server in front of `knowledge-base-api`: one endpoint per knowledge base (`/development`, `/loxone`), sign-in through Authentik; `search`, `list` (complete, by metadata filter and path prefix), `read` and `conventions` (the knowledge base's own house rules and its link id from `kb.yaml`) for readers, `write` and `delete` (any document under the knowledge base's content root) for editors, each write one commit made for the signed-in user |
| `miot-bridge-api` | API | Gateway between home automation controllers and Xiaomi MIoT devices. Manages device registry, translates commands, polls properties, dispatches change notifications |
| `qr-manager-api` | API | QR code redirect manager: allocates slugs, stores slug→URL, resolves via 302 redirect, renders QR images |
| `qr-manager-ui` | UI | Admin UI for `qr-manager-api`: create/edit/deactivate QR records, download images |
| `homelab-dashboard-ui` | UI | Dashboard UI for homelab services, driven by Unifi DNS records |

## Shared Packages

| Package | Purpose |
|---------|---------|
| `@radoslavirha/auth` | Framework-free inbound authentication: `Principal`, the verification-outcome vocabulary, a JWT verifier over static or JWKS keys, and the Zod config schema. Reads no request — a transport extracts the credential and applies the decision |
| `@radoslavirha/health` | Framework-free health check contract, registry and `application/health+json` report. Checks declare `critical`, which decides whether a failure gates readiness |
| `@radoslavirha/http-provider` | Auth-aware axios factory from Zod config: auth strategies, credential-to-header mapping, resilience policy. Framework-free, no logging |
| `@radoslavirha/miot-device` | Stateful MIoT device client: UDP transport, per-device stamp/handshake lifecycle |
| `@radoslavirha/otel` | OpenTelemetry bootstrap — traces + custom metrics via OTLP; logs via stdout JSON (no OTLP log export) |
| `@radoslavirha/resilience` | Transport-agnostic timeout / retry / circuit breaker over `AbortSignal`, backed by cockatiel |
| `@radoslavirha/tsed-auth` | Ts.ED wiring for `auth` — the request guard, `@Authenticate` / `@Anonymous` / `@CurrentPrincipal`, `PrincipalService`, OpenAPI security metadata, and a SuperTest helper |
| `@radoslavirha/tsed-health` | Ts.ED wiring for `health` — `/health/live`, `/health/ready`, `/health`, a `HEALTH_CHECKS` provider-type registry, and the SIGTERM drain sequence. Ships `MongoHealthCheck` on the `/mongoose` subpath (optional peers, so database-free apps never resolve mongoose) |
| `@radoslavirha/tsed-http-provider` | Ts.ED wiring for `http-provider` — builds clients from `externalApis` config and adds redacted outbound request/response logging |
| `@radoslavirha/tsed-migrations` | Forward-only migrations for Ts.ED apps — one `up` / `pending` / `verify` contract, run events, and a `MigrationsBootStep` that applies (`APPLY`) or verifies (`VERIFY`) at boot. The MongoDB engine (umzug, lease lock, order check, create-only index reconcile) is on the `/mongodb` subpath (optional peers) |
| `@radoslavirha/tsed-resilience` | Ts.ED `@RequestSignal()` decorator — an `AbortSignal` tied to the HTTP request lifecycle |
| `@radoslavirha/ui-auth` | OIDC authorization-code + PKCE login for the browser apps. Public client, **access token in memory only**, and **no iframe anywhere** — Authentik sets `X-Frame-Options: DENY`, so session recovery and renewal are top-level `prompt=none` redirects. A config may instead say `{ "type": "unauthenticated" }`: no login and no token |
| `@radoslavirha/ui-kit` | Shared design system and UI components for the UIs |

## Auth

Design, live status and IdP facts: the auth design and the Authentik integration contract in the
private knowledge base (skill `knowledge-base`).

### Which APIs verify (2026-09-07)

| API | State |
|-----|-------|
| `qr-manager-api` | **Enforcing.** `/qr-codes` answers `401` without a valid token. `GET /r/:slug`, `/health*` and `GET /qr-codes/:id/image` stay open |
| `miot-bridge-api` | **Enforcing.** All 16 REST routes need a token; `/health*` stays open. Commands also arrive over MQTT, which no decorator reaches — that identity is the broker's. The UDP command listener is gone |
| `knowledge-base-api` | **Enforcing.** One trust domain, `IDP`, on every route but `/health*` and the Swagger UI; no role names in code: each knowledge base maps the levels `READER` / `EDITOR` / `ADMIN` to IdP roles (`knowledgeBases[].roles`); reads need `READER`, writes `EDITOR`, `POST /reindex` `ADMIN`, in every knowledge base touched. No level in a knowledge base is `404`, as for a missing one |
| `knowledge-base-mcp` (MCP) | **Enforcing.** Every endpoint is an OAuth resource server; a token needs one of the endpoint's roles, and each tool its level (`reader` to search and read, `editor` to write). It calls the API with its own `knowledge-base-mcp` token, never the caller's, naming the caller in `On-Behalf-Of` on a write |
| `interactive-map-feeder-api` | **Enforcing.** One trust domain, `IDP`, on all four routes. The LaskaKit map logs in against the same IdP from its own Authentik application, so it is a second row in `trustedIssuers` rather than a second domain. The map has no credential yet |

An API's `auth` block is a map of trust domains it accepts, keyed by the service's own `AuthMethod`
enum — the inbound mirror of `ExternalApi` and `externalApis`:

```jsonc
"auth": { "IDP": { "type": "bearer-jwt", "trustedIssuers": [ … ] } }
```

Three properties worth knowing before changing any of it:

- **There is no off switch.** No mode, no `enabled` flag, no permissive verifier type. Every such
  state is one where a forgotten key in a values file leaves a service up, healthy and unauthenticated.
  A route is guarded by `@Authenticate()` or opened by `@Anonymous()`, both visible in the source.
- **A misconfiguration fails at boot, not at the first request.** The schema requires a key per
  declared `AuthMethod`, requires at least one trusted issuer, and is strict — a typo is a rejected
  key, not a silently stripped one.
- **A name is not a mechanism, and not a kind of caller.** The entry key says which callers a route
  admits; its `type` says how they are checked. One entry holds a *list* of trusted issuers, so a
  second cluster or a second IdP is configuration and no code. **A second entry is warranted only when
  some route must admit one issuer while refusing another** — the sole live case is the map's route in
  `interactive-map-feeder-api`, and it is marked in that service's enum as a workaround pending two
  `homelab` changes. What a caller may *do* is `roles`, checked with `@RequireRoles`, or — where the IdP's role names
  must stay out of code — by levels mapped to roles in config (`RoleMapping` from `@radoslavirha/auth`, used by
  `knowledge-base-api` and `knowledge-base-mcp`); `Principal.kind` is audit metadata and gates nothing.
- **Roles ride the `roles` scope.** A client that omits it is refused with `403` on a role-gated route
  even when the user holds the role — the same answer as not holding it.

### Frontend

`qr-manager-ui` logs in through Authentik (`auth.irha.cz`) as a public client. The whole app is gated:
an anonymous visitor gets a sign-in page and none of the routes.

`knowledge-base-ui` gates the same way with an OIDC `auth` block. With `{ "type": "unauthenticated" }`, which its
committed development config uses, it renders without a login and sends no token. In production it signs in
through the Authentik client `knowledge-base-ui`, gated by the group `knowledge-base-ui-user`.

Session handling closed on 2026-09-07 (`ed0bb43`): the access token is renewed a minute before it
expires, an expired one is never attached to a request, and a `401` reports as `unauthenticated`
rather than healthy.

**Renewal is a top-level `prompt=none` redirect, and cannot be anything else.** `automaticSilentRenew`
in oidc-client-ts uses a hidden iframe, which Authentik's `X-Frame-Options: DENY` forbids. The visible
cost is that the page reloads about twice an hour and unsaved form state does not survive it; the
return path is carried through the redirect so the user lands back where they were.

The callback route is `<AuthCallback>` from `@radoslavirha/ui-auth`. A frontend mounts it and supplies
how it navigates, its basename, and its home route — navigation is a prop rather than a `useNavigate()`
inside the package, since `homelab-dashboard-ui` has no router at all.

Four facts that are load-bearing and easy to get wrong:

- **No iframe.** `X-Frame-Options: DENY` on every Authentik response. Recovery, renewal and SSO are all
  top-level `prompt=none` redirects. A `302` passes through a frame unblocked, so an iframe approach
  appears to work until Authentik renders an actual page — which is how it survived review once.
- **SSO is global and so is logout.** One session covers all four `qr-manager` applications across both
  clusters and both stages; logging out of any one signs out of all of them. There is no per-environment
  logout.
- **`roles` is identical in every environment** (`qr-manager.admin`, no cluster, no stage). Only `iss`
  and `aud` separate a sandbox token from a production one, which is why `issuer_mode: per_provider`
  matters and why a verifier must pin `iss` and check `aud` by membership.
- **Config is templated per deployment.** The `homelab` values files are shared by both clusters, so
  `clientId`, `issuer` and `redirectUri` render from `VAR_CLUSTER` / `NAMESPACE`. Literals there would
  point server2 at server1's application.

`http://localhost:5173/callback` is registered on **sandbox applications only**, so `pnpm dev` performs
a real login against the real IdP. Use the **`verifying-auth-in-browser`** skill before calling any auth
change done: six bugs in this area passed a green test suite, and the skill carries the checklist plus
the Playwright traps (Authentik's shadow DOM, `ak-loading-overlay`, and counting redirect hops with
`request` rather than `framenavigated`).

## Observability (OTel signal routing)

| Signal | Transport | Notes |
|--------|-----------|-------|
| Traces | OTLP → alloy-receiver:4318/v1/traces | `WinstonInstrumentation` injects `trace_id`/`span_id` into every JSON log line |
| Custom metrics | OTLP → alloy-receiver:4318/v1/metrics | App-level counters/histograms only |
| Logs | stdout JSON → Alloy podLogs DaemonSet | Alloy parses JSON, extracts `trace_id` as Loki structured metadata; Grafana derived field links log row → Tempo trace |
| Node/host metrics | k8s-monitoring (node-exporter) | `HostMetrics` SDK instrumentation removed — k8s-monitoring covers node/container level |

`logs.enabled` in `OtelConfig` defaults to `false` in production helm values. OTLP log export can be re-enabled at any time for debugging by setting `logs.enabled: true`.

### Every entry point owns a root span

A log line without a `trace_id` is a missing span, not a logging fault: `WinstonInstrumentation` reads the id off the active span. The same missing span turns every Mongo query underneath into a parentless single-span trace — the miot-bridge poller produced ~7,500 of those per 6 hours before it had one.

| Entry point | Root span from |
|---|---|
| Inbound HTTP | `HttpInstrumentation` / `ExpressInstrumentation` |
| Inbound + outbound MQTT | `withMqttConsumeSpan` / `withMqttPublishSpan` (`packages/otel`), per-app broker identity via `MqttTracingService` |
| Poll tick, startup task, any scheduled work | `runJob` (`packages/otel/src/jobTelemetry.ts`) — span **and** `job.*` metrics |
| miot device UDP call, other uninstrumented outbound calls | `withClientSpan`, wrapped for miot by `apis/miot-bridge-api/src/otel/miotTracing.ts` |

Span names, tracer scopes, `job.name` values and `miot.*` attribute keys are constants in `apis/<api>/src/otel/telemetry.ts`. Adding a background job or listener: `.apm/skills/instrumenting-entry-points`.

**The poll tick is head-sampled.** At a 5s interval an always-on tick span is ~17k identical traces a day, which is what made a 6h Tempo search return nothing else. `DevicePropertyPollerService` traces at most one tick per `polling.traceIntervalMs` (default 60s) plus every tick that polls a device already failing; the rest run with tracing *suppressed*, so their Mongo and UDP calls are dropped instead of becoming orphan traces. The cost: a property change detected in a suppressed tick publishes its notification untraced. Set `polling.traceIntervalMs: 0` to trace every tick.

### Scheduled work is a metrics problem, not a tracing problem

A cron is deterministic — same work, same inputs, every tick — so correlating a log line to one exact iteration buys almost nothing; a fault that recurs every tick shows up in any of them. Traces are the sampled deep dive; **metrics are the always-on answer to "is this job healthy"**. `runJob` emits both from one call so the next job author cannot get only one, and **a run sampled out of tracing still records its metrics** — otherwise the sampling rate silently becomes the run rate.

Three reusable instruments, repo-local namespace (OpenTelemetry has no convention for in-process scheduled jobs; `faas.*` was rejected as claiming FaaS semantics a `setTimeout` does not have, `cicd.pipeline.run.*` lent its shape):

| Metric | Instrument | Unit | Attributes |
|---|---|---|---|
| `job.run.duration` | Histogram | `s` | `job.name`, `job.run.outcome` |
| `job.run.skips` | Counter | `{skip}` | `job.name`, `job.skip.reason` |
| `job.run.items` | Counter | `{item}` | `job.name`, `job.item.outcome` |

`job.name` must be a bounded static set — every value is a permanent series on all three. ~64 series per `miot-bridge-api` pod.

**`job.run.items` is what makes the poller's health legible.** The tick catches each device fault itself and turns it into back-off, so the *run* always reports success — run outcome alone would call the job healthy with every device dead.

**The poller cannot overrun, it runs late.** `scheduleNext` re-arms a `setTimeout` in `tick`'s `finally`, after the awaited work, so exactly one timer is ever armed: its `_ticking` guard is unreachable and emits no `overrun` skip. The effective period is `intervalMs + tick duration`, which is why production ticks arrive ~5.6s apart against a 5s setting. That drift needs no metric of its own — for a self-rescheduling chain there is no missed deadline to be late against, and `1 / (rate(job_run_duration_seconds_count) + rate(job_run_skips_total))` already gives the effective period.

### Health probe traffic is excluded from telemetry

`/health*` and `/healthz` produce no spans (`HttpInstrumentation.ignoreIncomingRequestHook` in `@radoslavirha/otel`) and no request-log lines (`requests.ignorePaths` in `@radoslavirha/tsed-logger`, on by default). At ~0.3 req/s per pod forever, they would otherwise dominate both Tempo and Loki while carrying no information.

The trace hook also suppresses `http.server.request.duration` for those paths — deliberate, since probe traffic is fast and constant-rate and would dilute every percentile of the real-traffic latency histogram. **Probe state is therefore a Kubernetes-layer fact only**, and must come from kube-state-metrics. `kube_pod_status_ready` **is** collected — added to the kube-state-metrics allow-list in `homelab` → `gitops/helm-values/k8s-monitoring.yaml`, alongside kubelet's `prober_*` counters, which say *which* probe failed. Reference: `homelab` → `docs/observability.md`. No alert consumes either metric yet, so a readiness failure is visible but silent.

## Communication

```mermaid
graph LR
    LaskaKit["LaskaKit IoT Map\nhardware"] -->|HTTP GET /data-sources/:src/cities/iot| IMA["interactive-map-feeder-api"]
    IMA -->|HTTPS| CHMI["ČHMÚ radar\nexternal"]

    HA["Loxone / HA controller"] -->|MQTT · HTTP| MBA["miot-bridge-api"]
    MBA -->|MIoT binary UDP| Xiaomi["Xiaomi devices\nLAN"]
    MBA -->|HTTPS| MiotSpec["miot-spec.org\nexternal"]
    MBA <-->|MQTT| MQTTBroker["MQTT broker"]
    MBA <-->|TCP| MongoDB1[("MongoDB")]
    MBA -->|MQTT · HTTP notifications| HA

    Clients["MCP clients\nClaude Code, phone"] -->|MCP /development, /loxone| KBM["knowledge-base-mcp"]
    KBM -->|REST /search /documents /conventions| KBA["knowledge-base-api"]
    KBA <-->|TCP| Postgres[("Postgres\npgvector")]
    KBA -->|HTTP /api/embed| Ollama["Ollama\nserver2"]
    KBA -->|HTTPS as GitHub App or token| GitHub["GitHub API\nexternal"]

    KBUI["knowledge-base-ui"] -->|"REST /knowledge-bases /documents/facets /documents/graph"| KBA
    KBUI -->|"openknowledge:// links"| OK["OpenKnowledge\ndesktop app"]

    QRU["qr-manager-ui"] -->|REST| QRA["qr-manager-api"]
    Phone["Phone / scanner"] -->|HTTP GET /:slug| QRA
    QRA <-->|TCP| MongoDB2[("MongoDB")]
```

## External Dependencies

| App | System | Protocol | Direction | Purpose |
|-----|--------|----------|-----------|---------|
| `interactive-map-feeder-api` | ČHMÚ | HTTPS GET | outbound | Precipitation radar images |
| `knowledge-base-ui` | `knowledge-base-api` | HTTP (the user's token, or none) | outbound | Knowledge base list, facets and link graph |
| `knowledge-base-ui` | OpenKnowledge | `openknowledge://` URL | outbound | Opens a document from the graph |
| `knowledge-base-ui` | GitHub | HTTPS link | outbound | Opens a document's file |
| `knowledge-base-mcp` (MCP) | `knowledge-base-api` | HTTPS (client credentials) | outbound | Search, list, read, conventions, and the writes: any document under the content root, and deletes |
| `knowledge-base-api` | Postgres (pgvector) | TCP | bidirectional | Index, search, schema migrations, indexing lock |
| `knowledge-base-api` | Ollama | HTTP | outbound | Embeds chunks and questions |
| `knowledge-base-api` | GitHub REST API | HTTPS (GitHub App or token) | outbound | Reads the git source (repository discovery, compare, tree, blobs); writes one file per commit through the contents API |
| `miot-bridge-api` | Xiaomi devices (LAN) | MIoT binary UDP | bidirectional | Device control, property read |
| `miot-bridge-api` | miot-spec.org | HTTPS GET | outbound | Device capability spec (on registration) |
| `miot-bridge-api` | MQTT broker | MQTT | bidirectional | Inbound commands, outbound notifications |
| `miot-bridge-api` | MongoDB | TCP | bidirectional | Device and notification storage |
| `qr-manager-api` | MongoDB | TCP | bidirectional | Slug→URL storage |
