---
type: component
component: knowledge-base-mcp
description: "MCP server that lets any MCP client search, read and write the knowledge bases served by knowledge-base-api, and load their skills, one endpoint per knowledge base."
tags: [knowledge-base, mcp, skills, auth, authentik]
---

# knowledge-base-mcp

New to the knowledge-base apps? Start with the [overview](../../docs/knowledge-base.md).

MCP server for the knowledge bases in `knowledge-base-api`: search, read and write them from any MCP client (Claude Code, Claude on the web or phone, ChatGPT, Cursor, a CI agent). One app, one MCP endpoint per knowledge base — today the development and the Loxone knowledge bases.

**Status: deployed to production on server1.** Two MCP endpoints (Streamable HTTP, stateless), `/development` serving the `development` knowledge base and `/loxone` serving `loxone`, with the same six reading and two writing tools, answered from knowledge-base-api; every write is one commit to the knowledge base's git source, made for the signed-in user. Production's endpoints require a sign-in through Authentik (OAuth 2.1, the MCP authorization spec). An endpoint is its knowledge base: the one it serves is set in config, and a caller never names one. The app mounts one endpoint per entry in `mcpServers`; another knowledge base is one more entry.

## Run it

```bash
pnpm --filter ./mcp/knowledge-base-mcp start     # NODE_ENV=localhost, config/localhost.json
```

Listens on port `4004`.

| Method | Path | |
|--------|------|---|
| POST | `/development`, `/loxone` | An MCP endpoint: Streamable HTTP, JSON responses, no sessions. Negotiates protocol `2026-07-28` (stateless, no `initialize`), `2025-11-25` and the earlier versions through `initialize`. Requires `Authorization: Bearer <token>` (or an API key, on a `local-api-key` endpoint) — see *Sign-in* |
| GET | `/.well-known/oauth-protected-resource/development`, `…/loxone` | The endpoint's Protected Resource Metadata (RFC 9728): its resource identifier, Authentik as the authorization server, the scopes to ask for |
| GET, DELETE | `/development`, `/loxone` | `405` — a stateless endpoint has no event stream to open and no session to end |
| GET | `/health/live` | Liveness. Always `200` |
| GET | `/health/ready` | Readiness. `503` while the process drains |
| GET | `/health` | Full report: `{ status, checks }` (`application/health+json`); `upstream-apis` is `warn` while the knowledge-base-api circuit breaker is open (never gates readiness) |

Point an MCP client at `http://localhost:4004/development` or `/loxone` (the transport is HTTP, there is no stdio mode); it signs you in through Authentik on first use. Deployed, the public URL adds the route prefix: `…/kb/development`, `…/kb/loxone`. To try it by hand: the MCP Inspector (`npx @modelcontextprotocol/inspector`, transport "Streamable HTTP", URL `http://localhost:4004/development`), or any HTTP client posting JSON-RPC with `Content-Type: application/json` and `Accept: application/json, text/event-stream`.

## Sign-in

Each endpoint is an OAuth resource server (unless configured otherwise: *API keys* below, or `unauthenticated` for trusted networks). A request without a valid token gets `401` with `WWW-Authenticate: Bearer resource_metadata="…/.well-known/oauth-protected-resource/<path>", scope="openid profile email roles"`; the client reads the metadata, finds Authentik, signs the user in (PKCE) and calls again with the token.

| Answer | When |
|--------|------|
| `401` `invalid_token` | No token, or one from another issuer, for another audience, expired, or badly signed. The reason is logged (`MCP_AUTH_REFUSED`), never sent. The request log records this `401` at `info`, not `error`: every new client starts with one |
| `403` `insufficient_scope` | A good token holding none of the endpoint's roles. Signing in again cannot help; the refusal names no role |
| `500` `server_error` | Authentik's signing keys could not be fetched — the token may be fine |

The token is checked by `@radoslavirha/auth` (issuer, audience, signature, expiry), as in the APIs, then for one of the endpoint's roles. It never leaves this server: tools call knowledge-base-api with the server's own token (*Upstream token*).

Each tool then requires its own level: `search`, `list`, `read`, `links`, `link_audit` and `conventions` need `READER`; `write` and `delete` need `EDITOR`. Each endpoint maps the levels to IdP roles in `mcpServers[].auth.roles`, one role or a list per level (today the knowledge base's own `knowledge-base-<kb>.reader` / `.editor`, the roles knowledge-base-api checks for the same knowledge base; Authentik gives editors the reader role too). Each endpoint checks its own roles and audience: a token for one is refused on the other. The audience is the knowledge base's Authentik application, `knowledge-base-<kb>-<cluster>-<namespace>`, because the MCP authorization spec binds a token to one resource and every endpoint is one. knowledge-base-api is one resource for every knowledge base, so its tokens (this server's own, too) carry its own audience, `knowledge-base-api-…`; both apps check the same `knowledge-base-<kb>.<level>` roles. A caller is shown only the tools of the levels it holds: a reader's `tools/list` has the six reading tools, an editor's all eight. A caller that calls a tool it was not shown gets the JSON-RPC error `Tool <name> not found` (`-32602`), the same as for a tool that does not exist, and the API is not called.

Claude Code uses a pre-registered client with a fixed callback port:

```bash
claude mcp add --transport http --scope user --client-id <client_id> --callback-port 33418 development-kb http://localhost:4004/development
claude mcp add --transport http --scope user --client-id <client_id> --callback-port 33418 loxone-kb http://localhost:4004/loxone
```

### API keys (a workaround)

For a deployment with no IdP, an endpoint can be `type: local-api-key` instead: the server checks a static key per user. This is a workaround — the sign-in above is the intended setup. A key never expires, changing one means changing the file or the configuration and restarting, and there are no OAuth clients to revoke. An endpoint is one type or the other, never both.

```json
"auth": {
    "type": "local-api-key",
    "users": {
        "jdoe": { "key": { "source": "file", "path": "/run/secrets/kb_jdoe" }, "roles": ["knowledge-base-development.editor", "knowledge-base-development.reader"] }
    },
    "roles": { "READER": "knowledge-base-development.reader", "EDITOR": "knowledge-base-development.editor" }
}
```

A client sends `Authorization: Bearer <key>`:

```bash
claude mcp add --transport http --scope user development-kb http://localhost:4004/development --header "Authorization: Bearer $(cat kb_jdoe)"
```

| Answer | When |
|--------|------|
| `401` | No key, or one no user of the endpoint has. No `WWW-Authenticate` challenge and no Protected Resource Metadata; the reason is logged (`MCP_AUTH_REFUSED`) |
| `403` | A user's key, the user holding none of the endpoint's roles |

A user's name becomes `On-Behalf-Of` on writes. `users` sits inside the `mcpServers` list, so it is written once per endpoint (roles may differ between them) and an environment variable cannot set a key there: use `source: file` (e.g. a Docker secret), or `value` in the file. Key files are read at boot; a missing or empty one stops it.

With no IdP the server cannot fetch its own token either. Give it a key of its own, a user of knowledge-base-api's `local-api-key` entry:

```json
"externalApis": {
    "KNOWLEDGE_BASE_API": {
        "baseURL": "http://knowledge-base-api:4003",
        "auth": { "strategy": "api-key", "key": { "source": "file", "path": "/run/secrets/kb_mcp" } }
    }
}
```

## Tools

All work on the endpoint's own knowledge base; none takes a `kb` (an extra `kb` argument is ignored). `tools/list` lists a tool only to a caller holding its level (*Sign-in*). A failure comes back as a tool result with `isError`, carrying the message.

| Tool | Level | Input | Returns |
|------|-------|-------|---------|
| `search` | `READER` | `query`; optional `filter` (`key:value,…` on `metadata` and `computed`), `limit` (1–50; the endpoint's `search.defaultLimit` when absent, lowered to its `search.maxLimit` — by default 8 and 50) | `hits[]`, best first: `id`, `anchor`, `title`, `heading`, `snippet`, `date`, `metadata`, `computed` |
| `list` | `READER` | optional `filter` (as for `search`), `prefix` (id prefix, e.g. a folder with its trailing `/`), `cursor` (`nextCursor` of the previous page), `limit` (1–500, default 100) | `documents[]` ordered by id: `id`, `title`, `version`, `url`, `metadata`, `computed` — no content; `nextCursor`, null on the last page. Complete, unlike `search`: every matching document across the pages |
| `read` | `READER` | `id` (from a hit) | `id`, `title`, `date`, `metadata`, `computed`, `version`, `markdown` — the whole document. An unknown id says to search first |
| `links` | `READER` | `id` (a document id, without `#section`) | `forward[]`, the links written in the document, in order: `kb` (link id; null when external), `id`, `url`, `anchor`, `origin` (`body` or `frontmatter:<key>`), `exists` (null when external), `reason` (`missing`, `unknown-kb`, `outside-mirror`); `backlinks[]`, the links pointing at it from any knowledge base: `kb`, `id`, `anchor`, `origin`. An unknown id says to search first |
| `link_audit` | `READER` | `kind` (`orphans`, `hubs` or `dead`), `mode` (`incoming`, `outgoing` or `both`; only for `orphans`, default `both`) | Not the neighbours of a document: use `links` for those. Lists only, never the graph itself, from the endpoint's own knowledge base (live links to other ones are not counted, a dead link into one is listed): `documents[]` (`id`, `title`) for `orphans` (no link in, none out, or by `mode`) and `hubs` (the ten most linked to, most first); `dead[]` (`source`, `target` as `kb:<link id>/<id>`, `reason`) for `dead`. The other list is empty |
| `conventions` | `READER` | none | `id` (the knowledge base's link id, from `kb.yaml` at its source root; `kb:<id>/<path>` resolves to the endpoint whose `conventions` show that `id`), `path` (e.g. `README.md`; `null` when none), `markdown` — the knowledge base's own house rules (folders, naming, frontmatter), read live from its source by knowledge-base-api. Empty `markdown` when the knowledge base publishes none |
| `write` | `EDITOR` | `id` (any `.md` path under the knowledge base's content root, at any depth), `content` (the whole markdown, frontmatter included), `version` (to rewrite; absent to create, and a create on an existing path is refused), optional `message` | `id`, `version`, `commit` |
| `delete` | `EDITOR` | `id` (a document under the content root), `version`, `reason` | `id`, `commit` |

`metadata` is the document's frontmatter as written; `computed` is what knowledge-base-api derived from where the document lives (`area`), kept apart so it never overwrites a key the author wrote. Paths and frontmatter are the knowledge base's own conventions (`conventions`); this server and its tool descriptions name none.

`search`, `list`, `read`, `links`, `link_audit` and `conventions` are read-only (`readOnlyHint`). The writing tools are not, and `delete` is destructive (`destructiveHint`), so clients that confirm such tools ask the user first. None is open-world.

**Conventions.** Every endpoint sends MCP server `instructions` in its `initialize` result, which clients that support them hand to their agent: by default, to search first, to call `conventions` before writing or preparing files for a manual commit, and to get the user's yes on every write. `conventions` is how an agent facing an empty knowledge base learns what to produce; it describes, the API's write checks still decide. A knowledge base publishes conventions by naming the file in its repository (`conventionsPath` in `kb.yaml`); knowledge-base-api's `knowledgeBases[].conventionsPath` is the fallback, and the repository's value wins.

**Link id.** `conventions` also returns `id`, which each knowledge base declares in `kb.yaml` at its source root ([Building a knowledge base](../../apis/knowledge-base-api/docs/building-a-knowledge-base.md)). It is not the endpoint's `mcpServers[].kb`, and the server instructions do not carry it. knowledge-base-api answers `503` for a knowledge base without a valid one, so that endpoint's tools return an error.

**Skills.** Every endpoint also serves the skills of its knowledge base through the MCP Skills extension (`io.modelcontextprotocol/skills`): `skills/list`, `skills/get`, and `resources/read` of `skill://<folder>/<file>` URIs, so a client that supports it can offer them to its agent. Claude Code asks for skills only on protocol `2026-07-28`; a client on an earlier version still gets the tools, and `skills/list` answers on any version. The skills are those knowledge-base-api's `GET /skills` and `GET /skills/file` serve, read live from the knowledge base's source: this server stores nothing, and a knowledge base without skills lists none. The caller needs `READER`, as for the reading tools, and an endpoint serves only its own knowledge base's skills, so two endpoints never clash on a skill name. A `skill://` URI is read only if a listed skill lists it; each file comes with its `sha256` digest, which the client checks. Like every call, it reaches knowledge-base-api with this server's own token.

**Writes.** knowledge-base-api validates every write (a `.md` path under the content root, frontmatter that parses), refuses anything that looks like a secret, and makes one commit through its GitHub App or token; this server holds no key to the repository. The user a write is for is the caller's verified token's `sub` (their Authentik username; on a `local-api-key` endpoint, the key's user name), sent as `On-Behalf-Of` — never a tool argument. `version` is opaque: pass the newest one held — from `read`, or the one the last write of that document returned.

| Answer | When |
|--------|------|
| `isError`, `status_code: 409`, `current: { content, version }` | The document changed since `version`, or a document being created already exists. Apply the change to `current.content`, show the user again, retry with `current.version` |
| `isError` with the API's message | `400` (broken frontmatter, a secret, a path outside the content root), `404` (the document is gone), `501` (the knowledge base's source cannot be written), or a `409` without the current document |

## Configuration

Every key with its type, default and meaning: [CONFIGURATION.md](./CONFIGURATION.md), generated from the configuration schema.

`config/localhost.json` (gitignored, local runs) and `config/test.json` (tests). Before a local run, put `knowledge-base-mcp`'s client secret into `externalApis.KNOWLEDGE_BASE_API.auth.request.body.client_secret` in `config/localhost.json` — it is read from the client's Authentik provider page and never committed. `config/localhost.json` mounts whichever `mcpServers` entries it has; at least one is required.

| Key | Description |
|-----|-------------|
| `server.httpPort` | Port to listen on |
| `publicURL` | Required. Public base URL: scheme, host and route prefix, no endpoint path — `http://localhost:4004` locally, `https://mcp.irha.cz/kb` deployed. An endpoint's resource identifier (and the audience clients ask Authentik for) is this plus its `path` |
| `mcpServers[]` | A list, one entry per MCP endpoint the app mounts, as many as configured (production: `development-kb`, `loxone-kb`). Each entry: `path` (in the app; the public route adds its prefix, `/kb`, and Traefik strips it), `kb` (the knowledge base it serves, its id in knowledge-base-api, e.g. `development`, `loxone`), `name`, `title`, optional `description` (what clients are told the endpoint holds; defaults to the package's), optional `instructions` (the MCP server instructions clients hand their agent; defaults to the generic `DEFAULT_INSTRUCTIONS` in `src/mcp/McpSettings.ts`), and `auth`. `name` also identifies the endpoint in logs, refusals and auth, so names must differ. At least one entry is required. Paths must differ, ignoring case |
| `mcpServers[].auth` | Required. `type` (default `oauth`), then for `oauth`: `issuer` (the shared client registration's Authentik issuer, advertised as the authorization server and the only `iss` accepted), `audience` (the endpoint's Authentik application for this environment), `key` (`{ source: jwks, uri: <issuer>jwks/ }`; an inline HS256 key in tests), `roles` (the endpoint's IdP roles per level, one string or a list: `READER` → `knowledge-base-<kb>.reader`, `EDITOR` → `knowledge-base-<kb>.editor`), `scopes` (default `openid profile email roles`; must include `profile` and `roles`). Or `type: unauthenticated`, for trusted networks only — no sign-in, anyone who reaches the endpoint is one principal: `defaultSubject`, optional `subjectHeader` (an unverified label for logs and `On-Behalf-Of`), `subjectKind`, and `roles` (the levels every request holds; absent grants every level, leave out `EDITOR` for a read-only endpoint). Or `type: local-api-key`, a workaround for when there is no IdP (*API keys*): `users`, keyed by user name, each with `key` (`{ source: file, path }` or `{ source: value, value }`), `roles` and optional `subjectKind`; and the endpoint's `roles` per level, both required |
| `mcpServers[].search` | Optional. How the endpoint searches; never a `search` tool argument. `defaultLimit` (default `8`): hits when the agent gives no `limit`. `maxLimit` (default and at most `50`, the API's cap): a larger `limit` is lowered to it. `defaultLimit` above `maxLimit` fails at boot. `model`: the embedding model for the vector leg (unset: the knowledge base's first configured model; it must be one of that knowledge base's models in knowledge-base-api). `weights.vector` (default `1`) and `weights.fullText` (default `0`), 0–10, at least one above 0: the RRF weights, sent on every search, so they override knowledge-base-api's configured `search.weights`. The defaults are this server's own constants, matching the API's |
| `externalApis.KNOWLEDGE_BASE_API` | knowledge-base-api: `baseURL` (from a laptop, the LAN route `https://api.server1.homelab.irha.cz/kb/knowledge-base`), resilience, and `auth` — `token-exchange` with a `client_credentials` request for `knowledge-base-mcp` (which holds `editor` on `knowledge-base-api`, for the audience, and on every `knowledge-base-<kb>` it serves, which the API authorizes on) to Authentik's token endpoint, form-encoded, scope `openid profile email roles` (without `profile`, `aud` is the bare client id and the API refuses the token). With no IdP: `strategy: api-key` (*API keys*) |
| `health` | Health endpoint configuration (optional) |
| `logger` | Log level and options (optional). `requests.request` and `requests.response` are forced off in code — a value here is ignored: a tool call's arguments are whole documents and may hold a secret |
| `otel` | OpenTelemetry exporters (optional, all off locally) |

### Adding an endpoint

One endpoint per knowledge base, sharing the tools. Config only — no code change, no release:

1. Add a `mcpServers` entry to the deployment's values under a new `UPPER_SNAKE_CASE` key: its own `path`, `kb`, `name`, `title`, `description` and `auth`. Say what the knowledge base covers in `description`, because the tools' own text is generic. Set `instructions` only to say more than the default does.
2. Point its `auth` at the knowledge base's own Authentik application (`knowledge-base-<kb>`, the one knowledge-base-api checks): `audience` is that application, `roles` its `reader` and `editor` roles. The application must be in the `accesses` of the shared client registration, and the `knowledge-base-mcp` client must hold its `editor` role, or the API refuses this endpoint's calls.

The route and the metadata rewrite cover every path under `/kb`. Removing an endpoint is removing its entry.

### Trying search settings

The `search` block makes a search experiment config only. To compare an embedding model or a full-text blend against the current endpoint, add a second entry on the same `kb` under its own `path` (e.g. `/development-qwen`) with a different `search`, point a client at it, and compare the answers; then copy the winner into the main entry, or remove the experiment. A changed `search` takes effect on restart. A second endpoint also needs its `auth` (step 2 above).

## Upstream token

The server calls knowledge-base-api as itself, never with a caller's token. http-provider's `token-exchange` caches the token until the API answers `401` — the token expired after its 10 minutes — then fetches a new one and retries that call once. No refresh code of its own: one refused call per token lifetime, and only while the server is in use.

`resilience.retry` applies to `search`, `list`, `read`, `links`, `link_audit` and `conventions` only. A write is sent once: one that failed may still have committed, and a replay would report `409`/`404` for a write that succeeded. After a timeout or a `5xx` the agent reads before trying again.

## Build and release

CI lints, builds and tests it and builds its image (`knowledge-base-mcp` stage of the root `Dockerfile`) on every change under this folder. A release deploys it to **production** on server1 (`deploy.json` → homelab `values-production.yaml`), at `https://mcp.irha.cz/kb/development` and `https://mcp.irha.cz/kb/loxone` — Traefik strips `/kb`, and rewrites the Protected Resource Metadata path `/.well-known/oauth-protected-resource/kb/…` to the app's own. Production only: the knowledge bases exist nowhere else.
