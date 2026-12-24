---
type: component
component: qr-manager-api
description: "QR code redirect manager that stores slug-to-URL mappings in MongoDB, resolves slugs with a 302 redirect and renders QR images."
tags: [qr-codes, mongodb, migrations, auth, authentik, health]
---

# qr-manager-api

Generic QR code redirect manager. Allocates 4-char slugs (nanoid), stores slug→URL mappings in MongoDB, resolves slugs via HTTP 302 redirect, and renders QR images.

Use case: print a QR code once; change the target URL at any time without reprinting.

## Consumed By

- `qr-manager-ui`: admin CRUD operations, with a bearer token from Authentik
- Phone / scanner: `GET /r/:slug` → 302 redirect to `targetURL`. Anonymous. Printed labels read `http://qr.home/<slug>`; the `/r` is added by a Traefik `addPrefix` middleware on the `qr.home` HTTPRoute in `homelab`
- Other services (e.g. future IoT management API): `POST /qr-codes` to allocate a slug, store it, embed `qrURL` in printed labels. **Needs its own credential** — a service calling this is a trust domain these routes do not yet admit, so onboarding one means a second `auth` entry, not sharing a human's token

## External Dependencies

| System | Protocol | Purpose |
|--------|----------|---------|
| MongoDB | TCP | Slug→URL record storage |

## REST API

`Auth` marks routes that require a bearer token — see [Authentication](#authentication).

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/r/:slug` | — | Resolve slug → `302 Location: targetURL`. `404` if unknown or inactive, `400` if not 4-char alphanumeric, `503` when the lookup circuit is open, `504` when the lookup times out |
| POST | `/qr-codes` | **Yes** | Allocate slug, persist record |
| GET | `/qr-codes` | **Yes** | List records. Query: `type`, `active` |
| GET | `/qr-codes/:id` | **Yes** | Get record by MongoDB id |
| PUT | `/qr-codes/:id` | **Yes** | Update `targetURL`, `label`, `type`, `active`; `null` or wrong-typed fields → 400 |
| DELETE | `/qr-codes/:id` | **Yes** | Delete record |
| GET | `/qr-codes/:id/image` | — | Render QR image. Query: `format=svg\|png`, `size` (px, PNG only, 64–1024, default 512), `ecLevel=L\|M\|Q\|H`, `download=1` (send `Content-Disposition: attachment` named `<slug>.<format>`) |

## Configuration

Every key with its type, default and meaning: [CONFIGURATION.md](./CONFIGURATION.md), generated from the configuration schema.

## Authentication

Guarded routes answer `401` without a valid bearer token, and `503` when the token could not be
verified — a JWKS fetch that timed out is our problem, not the caller's, and unlike `401` it is
retriable. Neither response says why; the operator-facing detail stays in the logs, because telling a
caller which part of a forgery to fix next is a gift.

Tokens come from Authentik. `config/localhost.json` points at the sandbox provider's live JWKS, so
local development runs the same code path production does. Get a token by signing in through
`qr-manager-ui` (`pnpm --filter=qr-manager-ui dev`) and copying it from devtools.

| Open route | Why |
|------------|-----|
| `GET /r/:slug` | The printed-QR redirect. A scanner is an anonymous phone camera |
| `GET /qr-codes/:id/image` | The admin UI renders it with `<img src>`, which cannot send a header. Protecting it would break every QR image in the app. It exposes a rendered code for a known id and nothing else — no target URL, no label |
| `/health*` | Kubernetes probes |

`@Authenticate` sits on the controller class, not on each method, so a route added later is protected
the moment it is written rather than the moment somebody remembers a decorator. `@Anonymous()` is the
per-route opt-out, and it sits next to the route it opens.

Configured under `auth`, keyed by [`AuthMethod`](./src/models/config/AuthMethod.enum.ts) — the trust
domains this service accepts. `IDP` is the identity provider, so a device holding a personal access
token from it is the same entry; a cluster's ServiceAccount tokens would be a separate one that these
routes do not admit. See [`@radoslavirha/tsed-auth`](../../packages/tsed-auth/README.md).

## Health

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health/live` | Liveness. Always `200` — no dependency I/O, by design |
| GET | `/health/ready` | Readiness. `503` when a critical dependency is down or the pod is draining |
| GET | `/health` | Full report: `{ status, checks }`. `200` for `pass` and `warn`, `503` for `fail` |

Checks: `mongodb` (**critical** — every route reads or writes Mongo). Shared, from
`@radoslavirha/tsed-health/mongoose`, and verified there against a real database. Reports
`pass` when Mongo is not configured.

Hidden from Swagger, excluded from traces and request logs. See
[`@radoslavirha/tsed-health`](../../packages/tsed-health/README.md).

## Commands

`dist/cli.js` is a command entry point for one-off Jobs; it does not start the HTTP server. It
needs the same rendered config as the server, `mongodb` enabled.

```bash
node --import /home/app/dist/otel/instrument.js dist/cli.js migrate up
```

| Command | Description |
|---------|-------------|
| `migrate up` | Applies every pending migration in `dist/migrations/mongo/` under a lease lock (`migrations`, `migrations_lock` collections), then creates the indexes the models declare (never drops one). Connects with `autoIndex: false`. Logs with `event: DB_MIGRATION` |

Exit codes: `0` done, `1` the command failed (including a config that does not parse, MongoDB
disabled or unreachable), `2` unknown command or option.

At start the server runs the same migrations by `migrations.mode`: `APPLY` (default) applies them
and creates the declared indexes; `VERIFY` applies nothing and refuses to start while one is
pending. A migration is a file in `src/migrations/mongo/` that uses the raw driver it receives,
never the app's code (a lint rule enforces it); see
[`@radoslavirha/tsed-migrations`](../../packages/tsed-migrations/README.md).

## Record Shape

```json
{
  "id": "mongo-objectid",
  "slug": "x7k2",
  "targetURL": "https://...",
  "label": "human readable name",
  "type": "iot-device | plant | other",
  "active": true,
  "qrURL": "{redirect.baseURL}/x7k2",
  "imageURL": "{baseURL}/qr-codes/{id}/image"
}
```

`qrURL` is what gets encoded into the printed QR. `targetURL` is what the scanner is redirected to.
