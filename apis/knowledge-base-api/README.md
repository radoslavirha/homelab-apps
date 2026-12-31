---
type: component
component: knowledge-base-api
description: "Indexes knowledge bases from git sources into Postgres with pgvector, serves hybrid search over REST, hands out a knowledge base's skills and commits schema-checked document writes back to the source."
tags: [knowledge-base, postgres, ollama, github, auth, health, observability]
---

# knowledge-base-api

How the knowledge-base apps, their callers and their stores connect: [diagram](../../docs/KNOWLEDGE.md#who-talks-to-whom).

Indexes knowledge bases into Postgres — full-text (`tsvector`) and vectors (pgvector, one HNSW index per embedding model) — and serves hybrid search over an internal REST API. Sources are pluggable: each knowledge base names one, and the first is a git repository read through the GitHub API, as a GitHub App or with a token. Chunking, embedding (Ollama) and search are shared by every source. A writable source (git) also takes writes — a whole document anywhere under the knowledge base's content root, or a delete — each one commit, checked against the version the caller last saw and against the knowledge base's own frontmatter schemas (`.ok/config.yml`). Nothing about a particular knowledge base — its folders, its document types, its frontmatter — is written in the code: one deployment serves any number of knowledge bases, each from its own repository.

## Consumed By

- A person with a token from a client for calling APIs by hand
- `knowledge-base-ui`, in production, with the signed-in person's token (from the UI's own Authentik client): `GET /knowledge-bases`, `GET /documents`, `GET /documents/facets` and `GET /documents/graph`. Its origin is the only one CORS allows
- The knowledge-base MCP server, with its own client-credentials token: search, read, and the write routes on behalf of its user
- Later: a chat-UI retrieval filter, with its own Authentik client

## External Dependencies

| System | Protocol | Condition | Purpose |
|--------|----------|-----------|---------|
| Postgres (`knowledge_base` database, pgvector) | TCP 5432 | always — readiness depends on it | Index, search, migrations, the indexing lock |
| Ollama | HTTP `POST /api/embed` | knowledge bases with `models` | Embeds chunks while indexing and questions while searching. Unreachable → search answers full-text only |
| GitHub REST API (`api.github.com`) | HTTPS, as a GitHub App or with a token | `source: GIT` | Repository discovery (an App's installations, or the one repository a token names), branch tip, compare, tree, blobs; the contents API (read, `PUT`, `DELETE` a file) for writes — needs *Contents: write* |
| Identity provider JWKS | HTTPS | `auth.IDP.type: bearer-jwt` | Verifies bearer tokens |

## REST API

Every route but `/health*` and the API documentation (the Swagger landing page at `/` and the UI it links to) needs a verified bearer token. What it may do is decided per knowledge base: each maps the levels `READER` (search, documents with their links, impact, graph and facets, conventions, skills, status, knowledge bases), `EDITOR` (`PUT`/`DELETE /documents`) and `ADMIN` (`POST /reindex`) to IdP roles in `knowledgeBases[].roles`, and a route needs its level in every knowledge base it touches. Levels are independent: a role grants only the levels it is listed under. `kb` defaults to every knowledge base the caller holds the route's level in (`403` when there is none). A knowledge base the caller holds no level in answers `404`, the same as one that does not exist; one it sees but lacks the level for answers `403`.

Who the caller is and what it may do are configured apart. **Who:** one `auth.IDP` block for the whole API: its trusted issuers (one per client: the UI's, the MCP server's own, and one for people calling it by hand), each with the API's own audience, `knowledge-base-api-<cluster>-<namespace>`, the same for every knowledge base. The API is one resource, and one request may span several knowledge bases (`kb` defaults to all of them), so a token addressed to one knowledge base would not fit. **What:** each knowledge base's own roles, `knowledge-base-<id>.<level>` from its Authentik application, which callers' tokens carry through `accesses`. knowledge-base-mcp is different on purpose: each of its endpoints is a resource of its own, so its tokens are addressed to the knowledge base's application; the roles are the same.

| Method | Path | Description |
|--------|------|-------------|
| GET | `/search` | Search. Query: `q` (required), `kb` (comma-separated ids), `filter` (`key:value,…` on `metadata` or `computed` — a repeated key means "or", different keys "and"; matches scalars and array members; values are strings, so a YAML `true` or `2` in frontmatter never matches), `limit` (1–50, default 10), `model` (answer with another configured model, to compare), `fullTextWeight` / `vectorWeight` (0–10, per-request RRF weights — to measure a blend). Returns `{ mode: VECTOR\|HYBRID\|FULLTEXT, models, results: [{ kb, externalId, anchor, title, heading, snippet, score, date, url, metadata, computed }] }`. Documents retired the OKF v0.3 way (§5.4) that make the `limit` are moved to the end, not dropped: frontmatter `status: deprecated`, or a non-empty `superseded_by` (a path or a list; the key sits on the old document, so the replacement it names is not moved). In every KB, whatever its `layout` |
| GET | `/documents` | One whole document. Query: `id` (an `externalId` or a result's `anchor`), `kb`. `404` when no readable KB holds it, `409` when several do and `kb` is omitted |
| GET | `/documents/list` | Documents without content, every match, ordered by `kb` then path. Query: `kb`, `filter` (as `/search`), `prefix` (path prefix), `cursor`, `limit` (1–500, default 100). `200 { documents: [{ kb, path, title, version, url, metadata, computed }], nextCursor }`; `nextCursor` is null on the last page. Plain SQL, no embedding; `404` for an unreadable `kb`, `400` for a bad `filter` or `cursor` |
| GET | `/documents/links` | A document's links (see *Indexing*). Query: `kb` (one id, required), `id` (a document id, no anchor), `include` (`metadata`, `computed`, comma-separated; any other value is `400`). `200 { forward: [{ kb, id, url, anchor, origin, exists, reason, title }], backlinks: [{ kb, id, anchor, origin, title }] }`; `title` is the target's (forward) or source's (backlink) title, null when no indexed document is behind the link or its knowledge base is not readable by the caller; `include` adds `metadata` and `computed` of that document as written, null where `title` is; `kb` in the answer is the link id (`kb.yaml`). An external link has `url` and `kb`, `id`, `exists`, `reason` null; `reason` is `missing`, `unknown-kb` or `outside-mirror`. Needs `READER` on `kb`; backlinks come from every served KB, whatever the caller's roles there. `404` for a missing document |
| GET | `/documents/impact` | Every document that depends on the given ones, directly or through others: what to check before changing them. Follows only the dependencies that documents declare (`impact.keys`, see *Settings the repository declares*), backwards and across every served KB. Query: `kb` (one id, required), `id` (repeatable, 1 to 100 document ids, no anchor), `include` (`metadata`; any other value is `400`). `200 { dependents: [{ kb, id, title, distance, via: [{ kb, id }] }] }`, each document once, those asked about left out, ordered by `distance`, `kb`, `id`; `distance` is the fewest dependencies to a document asked about, `via` the documents this one declares a dependency on that were asked about or are listed too; `include=metadata` adds the frontmatter as written; `title` and `metadata` are null for a KB the caller may not read; `kb` in the answer is the link id (`kb.yaml`). An empty list means that no indexed document declares a dependency. Needs `READER` on `kb`. `404` naming the ids that are not indexed; `501` when the KB has no `impact` block, never an empty list |
| GET | `/documents/graph` | The links between documents as a graph. Query: `kb` (comma-separated, default every readable KB), `include` (`metadata`, `computed`, `external`, comma-separated), `around` (a node id: only the documents within `depth` links of it, 1 to 3, default 2, links followed both ways across the readable KBs; `404` when that document is not readable or not indexed, `400` for a `depth` out of range), `filter` (repeatable `<source>.<key>:<value>`, `source` being `metadata` or `computed`, the key as `GET /documents/facets` lists it: only the documents whose field `key` is `value`, compared as text; the same key repeated means any of, different keys all of; with `around` that node stays whatever it holds; a link to a document the filter removes is dropped, and so are the stubs of documents that went; `400` for a malformed entry or another source). `200 { nodes, links, orphans, hubs }`: a node is `{ id: "kb:<link id>/<path>", kind, kb, docId, title, in, out, external }` (`in`/`out` distinct documents, `external` URL links); `kind` is `doc`, `missing` (with `reason`: `missing`, `unknown-kb`, `outside-mirror`), `hidden` (one per served KB the caller may not read, `{ id, kind, kb }` only) or `external`. `links` is `{ source, target, count }` per distinct pair, `orphans` the documents with no link in or out, `hubs` the ten most linked to. `include=metadata` adds `metadata` (the frontmatter), `include=computed` adds `computed`; neither is on a node by default, and `type` and `area` are no node fields, read them from those; `snippet` the frontmatter `description` or the first ~200 characters of the body. `include=external` adds one node per distinct URL the documents link to, `{ id: <URL as written>, kind: "external", in }` (`in` the citing documents), and one `links` entry per (document, URL); those change no document's `in`, `out`, `external`, `orphans` or `hubs`. With `around` they hang on the documents of the neighbourhood, the walk never goes through them and `around` cannot be a URL. Without `kb`, `403` when the caller reads no KB; `404` for an unreadable `kb`, `400` for an unknown `include` |
| GET | `/documents/facets` | The keys of the documents' `metadata` and `computed` fields. Query: `kb` (comma-separated, default every readable KB: the scope of the graph). `200 { facets: [{ source, key, distinct, values }] }`, ordered by `source` (`metadata`, then `computed`) and `key`; `distinct` counts the scalar values (objects, arrays and null are not counted), `values` is `[{ value, documents }]`, most documents first, or `null` when `distinct` is above `facets.maxDistinctValues` (default 50). Without `kb`, `403` when the caller reads no KB; `404` for an unreadable `kb` |
| PUT | `/documents` | A whole document: any `.md` path under the content root — see *Writing*. Header `On-Behalf-Of` (services). Body: `kb`, `id` (the path in the repository), `content` (frontmatter included), `version` (required to rewrite, absent to create), `message?` (commit body). `200 { id, version, commit }`; `400` with one `RULES_FINDING` per way the frontmatter breaks the KB's schemas |
| DELETE | `/documents` | A document under the content root. Header `On-Behalf-Of` (services). Body: `kb`, `id`, `version`, `reason`. `200 { id, commit }` |
| GET | `/conventions` | The knowledge base's house rules — see *Conventions*. Query: `kb` (one id, required). `200 { kb, id, path, markdown, version }` (`id`: the link id from `kb.yaml`), `path`, `markdown` and `version` `null` when it names no `conventionsPath`; `404` for a KB the caller cannot read; `500` when the named file is missing from the source; `501` when the source cannot read single files; `503` without a valid id or usable settings |
| GET | `/skills` | The knowledge base's skills — see *Skills*. Query: `kb` (one id, required). `200 { kb, revision, skills: [{ path, name, description, frontmatter, resources: [{ path, size, digest }] }] }`; `skills` is empty when it names no `skillsPath`; `404` for a KB the caller cannot read; `501` when the source cannot read folders; `503` without a valid id or usable settings |
| GET | `/skills/file` | One file of a skill. Query: `kb` (one id, required), `path` (as `/skills` lists it). `200 { kb, revision, path, size, digest, text, blob }`: a UTF-8 file in `text`, any other base64 in `blob`, the other of the two `null`. `404` for a path `/skills` does not list and for a KB the caller cannot read; `501` and `503` as `/skills` |
| GET | `/status` | Per readable KB: the `layout` rules applied (`null` when none), `contentRoot` and `mirrorRoot` (`null` when unset; all three `null` when its settings cannot be resolved), cursor (git: indexed commit), `rules` at that commit (see *Rules*; `null` before the first run), last run (start, end, outcome, error), last success, document and chunk counts, documents per computed `area`, per model its `dimensions`, whether it is `active` (answers questions) and its embedded and pending chunks; plus this pod's loop state |
| GET | `/knowledge-bases` | The knowledge bases the caller may read. `200 { knowledgeBases: [{ id, linkId, level, layout?, source, git? }] }`: `id` is what `kb` takes, `linkId` the id in `kb.yaml`, `level` the caller's highest (`ADMIN`, `EDITOR`, `READER`), `layout` the convention the content follows, absent when none. `source` says which block describes it: for `GIT`, `git: { webUrl, branch, contentRoot? }`, the repository's page, the configured branch or the repository's default, and the content root. `git` is absent while the repository cannot be looked up (GitHub unreachable), logged as `KB_REPOSITORY_UNREADABLE`. One without a valid link id or usable settings is left out (`503` if none is left); `403` when the caller reads none |
| POST | `/reindex` | Starts a run. Query: `kb`, `full=true` (ignore the cursor and read everything — the recovery path). The only way to build a knowledge base for the first time or to embed a backlog above `indexer.maxScheduledEmbeddings`. Answers once it is known what happened: `202 { knowledgeBases, full, state: STARTED }` when this pod took the index lock; `202 { …, state: QUEUED }` when a run is in progress in this pod (this one follows it, merged with other queued requests); **`409`** when another pod holds the lock — nothing was started, try again when its run ends |

A knowledge base is served only when its source declares an id in `kb.yaml` at its root (*Knowledge base id*) and its settings resolve (*Settings the repository declares*): otherwise search, documents, conventions, skills and reindex answer `503` when they name it, and leave it out (as `GET /knowledge-bases` does) when `kb` is omitted (`503` if none is left).

## Knowledge base id

Each knowledge base has two ids. `knowledgeBases[].id` is the deployment's local handle: `kb` in requests, the Postgres key, authorization, telemetry. The **link id** is `id` in `kb.yaml` at the source root (git: repository root), format `^[a-z][a-z0-9-]{0,31}$`: what a link to the knowledge base names, served by `GET /conventions`. See [Building a knowledge base](docs/building-a-knowledge-base.md).

- **Read at the indexed commit, once per commit** (before the first index run, at the branch head). Not stored in Postgres.
- **Missing or invalid file, or a source that cannot read single files or does not answer: `503`**, logged as `KB_ID_INVALID` or `KB_ID_UNREADABLE`. The API still boots, indexing and `GET /status` are unchanged, other knowledge bases are unaffected.
- **Recovery:** push a valid `kb.yaml`; the next scheduled run indexes that commit. `POST /reindex` is refused too, so with `indexer.enabled: false` an already indexed knowledge base cannot pick it up.
- **Rollout:** add `kb.yaml` to every knowledge base repository before deploying a version that requires it.

## Settings the repository declares

What describes the content lives in the knowledge base's repository; what describes one deployment (`id`, `source`, `roles`, `models`, `tsConfig`, `chunking`, `git.repository`, `git.github`, `git.branch`) stays in `knowledgeBases[]`. For each setting below the repository's value wins, the API config is the fallback, then the default. A value in the repository replaces the fallback whole, lists included.

| Setting | In the repository | Fallback in `knowledgeBases[]` | Default |
|---------|-------------------|--------------------------------|---------|
| content root | `.ok/config.yml` `content.dir`, or `kb.yaml` `contentRoot` (a repository without OpenKnowledge) | `git.contentRoot` | none: one of the three must set it |
| mirror root | `kb.yaml` `mirror.root` | `git.mirrorRoot` | no mirror |
| content type | `kb.yaml` `contentType` | `contentType` | `MARKDOWN` |
| conventions file | `kb.yaml` `conventionsPath` | `conventionsPath` | none |
| skills folder | `kb.yaml` `skillsPath` | `skillsPath` | none: no skills |
| layout | `kb.yaml` `layout: OKF` | `layout: OKF_V0_3` | no convention |
| excluded prefixes | `kb.yaml` `exclude` | `git.exclude` | `[]` |
| extensions | `kb.yaml` `extensions` | `git.extensions` | `[".md"]` |
| documents without links | `kb.yaml` `links.exclude` | `links.exclude` | `[]` |
| dependencies | `kb.yaml` `impact.keys` | none | impact is off |

```yaml
# kb.yaml
id: my-knowledge-base
contentType: MARKDOWN
layout: OKF
conventionsPath: README.md
skillsPath: content/.agents/skills/
mirror:
  root: mirror/
links:
  exclude: ["**/CHANGELOG.md"]
impact:
  keys: [dependsOn]
```

- **`impact.keys`** names the frontmatter keys under which a document lists the documents it depends on; the names are the knowledge base's own. The block turns `GET /documents/impact` on, also with an empty list: for a knowledge base that others depend on. `keys` is required in it, so that a misspelled one is an error.
- **`links.exclude`** is a list of globs over the document's path from the repository root (`exclude` is a list of path prefixes). A matching document is indexed and searched, but its links are not recorded; links other documents make to it are.
- **Resolved per commit.** Requests (write checks, roots, conventions, `/status`, `/knowledge-bases`) use the indexed commit, before the first index run the branch head. An index run uses the commit it lists.
- **A changed setting reaches what is stored by itself:** when the resolved settings differ from those at the last indexed commit, the run lists the whole tree. A change to the API config alone does not: run `POST /reindex?full=true`.
- **The layout's version comes from the content:** `okf_version` in `index.md` of the content root. A missing or unknown version gets the newest rules the API knows, and a warning (`KB_LAYOUT_VERSION_UNKNOWN`).
- **Invalid settings** (a value of the wrong shape, an unknown `layout` or `contentType`, no content root anywhere, `contentRoot` and `content.dir` that differ, roots inside one another) are logged as `KB_SETTINGS_INVALID`. The index run fails and the cursor stays, so the knowledge base goes on serving the last indexed commit; with none it answers `503`. Other keys in `kb.yaml` are ignored. An `.ok/config.yml` that cannot be read declares no `content.dir`; *Rules* reports what is wrong with it.
- **A source that does not answer** is logged as `KB_SETTINGS_UNREADABLE` and read again on the next call.
- **Rollout:** an older version ignores these keys. Add them to `kb.yaml` at any time; remove a key from the API config only once every pod runs a version that reads it from the repository. A `links.exclude` committed before every pod reads it needs one `POST /reindex?full=true`. An `impact` committed before the version that reads it: `GET /documents/impact` answers an empty list until that version's first index run is done.

## Writing

`PUT /documents` and `DELETE /documents` write to the knowledge base's source, one commit per call — for git, one call to GitHub's contents API as the App or the token's owner; no clone, no branch. The commit names the person a write is for (a username — letters, digits, `_ . @ + -`), and who may choose that name depends on the caller:

- **A service writing for a person** must name them in `On-Behalf-Of`; without it the answer is `400`. A caller is a service when its trusted issuer says so (`subjectKind: "service"`; the default is `human`).
- **A person** writes under the `sub` of their own token and leaves the header out. Naming somebody else is refused with `403`.
- **Under an `unauthenticated` auth entry** a missing header falls back to that entry's subject.

```mermaid
sequenceDiagram
    participant C as Caller (knowledge-base-mcp)
    participant A as knowledge-base-api
    participant G as GitHub contents API
    participant I as Indexer
    C->>A: PUT /documents (kb, id, content, version) + On-Behalf-Of
    A->>A: EDITOR level, path under contentRoot, frontmatter parses
    A->>A: in the parser process: no secret, title, chunks and links within the limits
    A->>G: read .ok/config.yml + schemas at the branch tip
    A->>A: schemas in scope validate the frontmatter (finding = 400)
    A->>G: PUT the file, sha = version
    G-->>A: commit, or refused (blob changed, file exists)
    A-->>C: 200 {id, version, commit}, or 409 with the document in data.current
    A-)I: incremental run for that KB, not awaited
```

The commit message (`Via` is fixed text, on every write, whoever the caller is):

```
kb: <document title, else its path | delete <id>>

<message, when given>

On-behalf-of: <username>
Via: knowledge-base MCP
Reason: <reason>            (deletes only)
```

**Writes go only under the content root**, and there are no rights inside it: an `EDITOR` may create (`PUT` without `version`), rewrite (`PUT` with `version`) and delete any `.md` path under the content root, at any depth (`content/users/jdoe/a/b.md`). Refused with `400`: a path outside the content root, under the mirror root or `skillsPath`, with an empty, `.` or `..` segment, or not ending in `.md`. Every write gets the generic checks: a frontmatter, when there is one, must be closed and parse as a YAML 1.2 mapping with no key written twice. Then the knowledge base's own frontmatter schemas (*Rules*), read at the branch tip, validate it; a document that breaks them is refused with `400 { name: BAD_REQUEST, message, status, errors: [{ name: RULES_FINDING, file, path, message }] }`, one entry per finding (`file` the schema, `path` the key in the frontmatter, dot-separated, empty for the frontmatter as a whole), and the `message` lists them too. Nothing is committed.

**Anything that looks like a secret is refused**, in the content, the message or the reason: private keys, the token formats of providers that the recommended rules of [secretlint](https://github.com/secretlint/secretlint) and its rules for OpenRouter and Langfuse know, JWTs, a credential in a URL, a secret word with a value (`password: …` holding a digit), a `kv/…` path, and long high-entropy strings mixing cases and digits. Every rule breaks with `400` and says what to change, never the secret.

**A document that takes too long to parse is refused** with `400`, before anything is committed: the write runs the same parsing as an index run, under the same limits (*Parsing*).

**`version` is the document's revision as the source checks it — for git, the file's blob SHA** — the same value `GET /documents` returns. A rewrite or delete sends it to GitHub as `sha`; GitHub refuses the commit when the file has another blob, and refuses a create of a file that exists. On a refusal the API reads the file on the branch and answers:

| Case | Answer |
|------|--------|
| The file's blob is not `version` | `409 { name: CONFLICT, message, status, errors: [], data: { current: { content, version } } }` — the document as it is now |
| The blob is still `version` — the branch moved under the write | retried once; refused again → `409` with the document |
| The file is gone | `404` |
| A create, and the file exists | `409` with the document — a retried create whose first try landed sees its own content |

Apply the change to `data.current.content` and write it with `data.current.version`. (`data.current` is `null` when a create is refused twice while the file does not exist.) The `version` a write answers is valid at once for the next write of that document.

A write goes to GitHub once. A `5xx` or a timeout from it may come after GitHub committed the write, so the API does not replay it: read the document before trying again. (Reads keep `github.retries`.)

Writes run one at a time in a pod (GitHub's contents API conflicts on parallel writes to one branch). After each one an **incremental indexing run is started** for that knowledge base, not awaited — the same run `POST /reindex` starts, under the same lock — so `GET /documents` and search see the write within seconds. A source that cannot be written answers `501`.

## Conventions

A knowledge base can name one file in its source as its conventions — `conventionsPath` in `kb.yaml` (or `knowledgeBases[]`), e.g. `README.md`: what goes where, naming, the frontmatter each kind of document carries. `GET /conventions` serves it, so an agent facing an empty knowledge base, or preparing files for someone to commit by hand, learns its rules from the knowledge base itself (knowledge-base-mcp's `conventions` tool).

- **Read from the source, as it is now, on every call** — not from the index: the file is usually outside the content root, and an agent asks for it rarely. For git, one GitHub contents call.
- **Unset is a normal answer** (`200`, `path`, `markdown` and `version` null). A named file the source does not hold is a configuration mistake and answers `500`, rather than reading as "none".
- **It informs, it does not enforce.** Indexing takes any markdown under the content root and the mirror root, and the write routes check the generic rules and the KB's schemas (*Writing*, *Rules*), whatever the file says.

## Skills

A knowledge base can keep skills about itself in one folder of its repository — `skillsPath` in `kb.yaml` (or `knowledgeBases[]`), e.g. `content/.agents/skills/`. A skill is a folder holding a `SKILL.md`, as the [Agent Skills specification](https://agentskills.io/specification) defines it. `GET /skills` lists them and `GET /skills/file` returns one file, so a client without the repository can load them; `knowledge-base-mcp` offers them to MCP clients.

```mermaid
flowchart LR
    R["KB repository: skillsPath folder"] -->|"read at the indexed commit"| A["knowledge-base-api"]
    A -->|"GET /skills"| C["client: names, descriptions, file list"]
    A -->|"GET /skills/file"| F["client: one file"]
    R -.->|"never indexed, never written"| X["search and PUT /documents"]
```

- **Which folders count:** every folder at any depth under `skillsPath` with a `SKILL.md` whose frontmatter has `name` (lowercase letters, digits and single hyphens, at most 64 characters, equal to the folder's name) and `description` (1–1024 characters). At most 512 files and 16 MiB per skill. A nested skill's files belong to the enclosing skill too. A folder that does not fit is left out and logged as `KB_SKILL_SKIPPED`; the others are served.
- **Read from the source at the indexed commit** (before the first index run, at the branch head), not from the index. The pod keeps the last commit's skills per knowledge base; the first request on a commit reads every file of every skill, to compute its `digest` (`sha256:` and hex).
- **Outside the search and the write routes:** nothing under `skillsPath` is indexed, even inside the content root, and `PUT`/`DELETE /documents` refuse it with `400`. Skills change through the repository only.

## Rules

A knowledge base's rules live in its own repository, in the files OpenKnowledge reads: `.ok/config.yml` at the repository root (`contentRules.frontmatter`: `enabled`, and `schemas`, each entry a JSON Schema `file` relative to the repository root, `appliesTo` a glob or a list of globs where a leading `!` excludes and none means every document, and `enabled: false` to park it) and the schema files it names. Nothing about a particular knowledge base is written in the API.

- **Read at each index run, at the commit being indexed, once per commit.** The pod keeps the last commit's rules per knowledge base; a run on an unchanged commit, and `GET /status` on a pod that ran it, fetch nothing. Another pod reads them once, at the stored cursor, when asked.
- **No `.ok/config.yml` means no rules.** Anything else wrong — YAML that does not parse, a section of the wrong shape, a malformed mapping, a glob that does not compile, a schema file missing at that commit or not JSON, a schema the validator refuses or would partly ignore (below) — is listed in `/status` under `rules.errors` and logged (`KB_RULES_INVALID`) once per commit; the rest is kept and **the index run goes on**. A source that does not answer is reported the same way and read again next time. A mapping's `loaded` in `/status` says whether its schema validates.
- **Applied as OpenKnowledge applies them**, only when `contentRules.frontmatter.enabled` is `true` (its default is `false`); a mapping with `enabled: false` validates nothing. `appliesTo` globs match the path inside the content root without extension (`specs/auth/spec` for `content/specs/auth/spec.md`); a document is in scope when it matches a positive glob and no `!` one, a list with only `!` globs gains an implicit `**`, and none means every document. A glob that does not compile (an empty one, an unclosed `[`, `(` or `{`) matches nothing. Every schema in scope validates the frontmatter, each once however many mappings bring it in; no frontmatter, or one that does not parse, validates as `{}`. Documents under the mirror root are in no scope.
- **On a write** the rules at the branch tip apply, and a finding refuses it (*Writing*). **At an index run** the rules at the indexed commit apply, and a document that breaks them (pushed past the API) is **still indexed**: each finding is logged (`INDEXER_RULES_FINDINGS`) and counted (`knowledge_base.rules.findings`).
- **Schemas are JSON Schema, validated by ajv** (`JsonSchemaValidator`, compiled once per commit): draft 2020-12, or draft-07 when `$schema` names draft-07 or draft-06; `ajv-formats` formats. In **strict mode**, so whatever ajv would otherwise skip is a rules error instead: an unknown keyword (a typo, an `x-` key), a type-specific keyword without its `type` (`properties` without `type: object`), an unknown `format`. `required` naming a key without a property schema and lists of types stay allowed. A finding's `message` is ajv's (`must have required property 'type'`).

## Search

Two legs merged with weighted reciprocal rank fusion: full-text (the question's lexemes ORed, `ts_rank_cd`) and vector (cosine distance on the model's HNSW index). **Default weights are vector only** — in the model measurement vector alone beat plain RRF — and full-text answers whatever the vector leg cannot: a knowledge base without a model, chunks the model has no vector for yet (a deferred backlog, a failed batch — `mode: HYBRID`), or every knowledge base when the question cannot be embedded (`mode: FULLTEXT`). Measure a blend before configuring it:

```bash
KB_API_URL=http://localhost:4003 KB_API_TOKEN=… node scripts/evaluate-search.mjs questions.json 0:1 0.25:1 0.5:1
```

## Indexing

```mermaid
flowchart TD
    T["timer (intervalMs), POST /reindex, or a write"] --> L{"Postgres advisory lock"}
    L -->|"held by another pod"| S["skip: overrun (POST /reindex: 409)"]
    L -->|"taken"| KB["for each knowledge base"]
    KB --> CH["settings at the tip, then source.changes(cursor): compare or full tree"]
    CH --> RU["rules at the new commit: .ok/config.yml + schemas"]
    RU --> PA["parser process: title, chunks, links"]
    PA -->|"over a limit"| SK["skip the document, logged"]
    PA --> VA["validate frontmatter: findings logged, document still indexed"]
    VA --> UP["upsert documents, chunks and links"]
    UP --> DE["delete what is gone"]
    DE --> CU["store cursor"]
    CU --> EM["embed pending chunks (Ollama)"]
```

```
every intervalMs (default 5 min), one pod at a time (Postgres advisory lock), incremental only:
  for each knowledge base:
    settings at the branch tip        kb.yaml + .ok/config.yml over the API config; invalid fails the run
    source.changes(cursor)            git: compare cursor…branch tip; full tree listing on the first
                                      run, changed settings, a force-push, diverged history, or a
                                      comparison of ≥300 files (counted before roots and extensions
                                      filter them)
    rules at the new cursor           .ok/config.yml + its schema files, once per commit; never fails the run
    title                             frontmatter title, else the first H1, else the file name
    links                             markdown links, frontmatter superseded_by and impact.keys, see below
    chunk                             markdown (parsed as mdast: setext headings count, a heading
                                      inside HTML, a list or a quote does not): H2/H3 sections,
                                      heading path on each, split at paragraphs over maxChars,
                                      never inside code or HTML (tables keep their header row)
    validate frontmatter              by the schemas in scope; findings logged and counted, never skipped
    upsert documents + chunks + links chunks reconciled by hash — unchanged text keeps its vectors
    copy vectors to identical chunks  a renamed file is not embedded again
    delete what is gone               complete snapshot: everything not in it
    store cursor
    embed chunks with no vector       per model, in batches; embedder down → stays pending
```

**First builds and big backlogs are started by hand** (`POST /reindex`): a full embed saturates the Ollama node for ~25 minutes and evicts its chat model. A scheduled run skips a knowledge base that was never indexed (no cursor and no successful run; a built one whose cursor a migration cleared is listed in full), and leaves a model's backlog above `indexer.maxScheduledEmbeddings` (300) pending — `/status` shows it. Requests pass a short `keep_alive` (1m) so a chat model gets its memory back.

**A run stops when the pod does.** On shutdown (a deploy) the run is aborted: the indexer stops between documents and embedding batches and cancels the GitHub or Ollama call in flight or the document being parsed, so the pod drains inside its deadline. The same happens when the connection holding the index lock is lost. The knowledge base it was on records `INTERRUPTED` (not `FAILURE`, and no `job.run.items` either way); every step is idempotent, so the next run carries on — after a deploy during a first build, `POST /reindex` again.

**A file named `_history.md` is never indexed**, in any folder: a generated docs history is git data, not knowledge. It is not stored, so search, `read`, the list, links and the graph do not have it; it stays in the repository. The same holds for every file under `skillsPath` (*Skills*).

**A document that cannot be indexed does not stop a run.** A file whose text holds a NUL byte (e.g. a UTF-16 markdown file), which Postgres cannot store, or that exceeds a limit of the parser (*Parsing*) is skipped and logged as `INDEXER_DOCUMENT_SKIPPED` with its `externalId`; the rest is indexed and the cursor moves on. A version of it that was indexed before stays. Editing the file puts it back in the next diff. A storage error or a parser that does not start still fails the run, so the next run retries it.

**Links** are taken from each document's markdown (inline, reference-style and autolinks; not images, not code), from its frontmatter's `superseded_by` and from the frontmatter keys in `impact.keys`, then stored in `document_links`. A link under one of those keys is marked there as a dependency; everywhere else it is a link like any other. They are resolved by path alone, as [Building a knowledge base](docs/building-a-knowledge-base.md#links) describes; a link to a heading of the same document is none. Whether a target exists is asked at query time (`GET /documents/links`), so the order knowledge bases are indexed in does not matter. A document's links are replaced whenever a run lists it, unchanged or not, and a document that matches `links.exclude` keeps none; a run lists the whole tree when any document's links come from an older version of the extractor. Its chunks likewise: a document chunked by an older version of the chunker is chunked again on the next run, which lists the knowledge base in full until none is left, and a chunk whose text did not change keeps its vectors.

Git documents get `metadata` from their frontmatter, exactly as written, and `computed` from their path: `area` is the first folder inside the content root or the mirror root, whichever holds the file (none for a file directly in it), so each repository's folder under the mirror root is an area of its own. Nothing else comes from the path: the repository a mirrored doc came from is the `repos` key the mirror writes into its frontmatter. A filter key matches either column, so `repos:homelab` finds notes naming the repo and the docs mirrored from it. `title` is the frontmatter `title`, else the first H1, else the file name; `date` from `date` or `created`; `version` the file's blob SHA; `url` at the indexed commit.

**An OKF knowledge base** (`layout: OKF` in `kb.yaml`, or `OKF_V0_3` in the API config) has an [OKF v0.3](https://github.com/open-knowledge-format/open-knowledge-format) bundle as its content root. The indexer then leaves out what OKF says is no concept or no part of the bundle: `index.md` and `log.md` at any level (§3.1) and every file or folder whose name starts with `.` (§3.2); the mirror root is no bundle and is read as usual. A file without `type` is still indexed. Frontmatter is kept as written: a scalar where OKF expects a list (`tags: finance`) stays a scalar, and a filter matches it the same as a one-item list (§11.2). Everything else OKF asks for comes from the KB's own schemas. A layout set in `kb.yaml` drops an already indexed `index.md` or `log.md` in the run that indexes that commit; one set in the API config only at the next complete listing (`POST /reindex?full=true`).

### Parsing

The secret scan, title, chunks and links of a document are computed in a child process (`src/parserProcess.ts`), so that the server answers meanwhile, however long a document takes. It starts on first use and stays, gets none of the server's environment, and processes one document at a time.

- **Two limits,** `parser.timeoutMs` and `parser.maxHeapMb`. A document that exceeds one ends the process, and the next document gets a new one. On half a CPU an 80 KB document takes 2 to 4 s of the default 10 s: raise the limit when documents get much larger.
- **Memory:** the child counts towards the container's limit. At the default heap it needs up to about 180 MB.
- **A process that does not start** is logged as `PARSER_START_FAILED` with what it printed. A write then answers `503`.

## Commands

`dist/cli.js` is a command entry point for one-off Jobs; it does not start the HTTP server. It
needs the same rendered config as the server.

```bash
node --import /home/app/dist/otel/instrument.js dist/cli.js migrate up
```

| Command | Description |
|---------|-------------|
| `migrate up` | Applies every pending migration in `dist/migrations/` (recorded in `pgmigrations`) under an advisory lock, on a session of its own with `lock_timeout` set and no `statement_timeout`; then creates each model's HNSW index and each knowledge base's row, whatever `migrations.mode` says. Logs with `event: DB_MIGRATION` |

Exit codes: `0` done, `1` the command failed (including a config that does not parse, or
PostgreSQL unreachable), `2` unknown command or option.

## Configuration

Every key with its type, default and meaning: [CONFIGURATION.md](./CONFIGURATION.md), generated from the configuration schema.

| Key | Description |
|-----|-------------|
| `database` | `host`, `port`, `database`, `user`, `password`, `sslMode` (`DISABLE`\|`REQUIRE`\|`VERIFY_FULL` + `caFile`), `pool`, `statementTimeoutMs` |
| `migrations` | `mode`: `APPLY` (default) applies pending migrations at start, then creates each model's HNSW index and each knowledge base's row; `VERIFY` applies nothing and refuses to start while a migration is pending, a model's index is missing or stale, or a knowledge base's row is missing or differs (`source`, `tsConfig`). A database ahead of the image is accepted |
| `github` | One of two shapes, by `type`. **`app`** (the default when `type` is absent): `clientId`, `privateKey` (`{ source: value, value }` or `{ source: file, path }`, PEM as GitHub issues it). **`token`**: `token` (`{ source: value, value }` or `{ source: file, path }`), a fine-grained personal access token with *Contents: read and write* and *Metadata: read* on the repository; commits are authored by its owner, `On-behalf-of` still names the caller. A token file is read again at every rediscovery after a failed run, so a rotated token needs no restart. Both: `baseUrl`, `timeoutMs` (per attempt: each retry gets its own; a rate-limit wait is not counted), `retries`. The default credentials of every git knowledge base without its own `git.github`. The repository is a knowledge base's `git.repository` |
| `embeddings.models[]` | `name` (Ollama tag), `dimensions`, `documentTemplate` (`{title}`, `{text}`), `queryTemplate` (`{query}`). Each model gets its own partial HNSW index when migrations run. Correcting a wrong `dimensions` before anything was embedded drops the old index; with vectors of the old size stored, the boot fails — a model's dimensions cannot change under one name, add a new entry |
| `embeddings` | `batchSize`, `keepAlive` (default `1m`) |
| `knowledgeBases[]` | `id`, `source` (`GIT`), `tsConfig` (Postgres text search configuration), `models` (first answers questions), `roles` (`READER`, `EDITOR`, `ADMIN`, each required: one IdP role or a list), `chunking` (`maxChars` default 3000, `overlapChars`), `git` (`branch`, `repository`, `github`: this knowledge base's own App or token, same shapes as the root `github`). Fallbacks for what the repository declares (*Settings the repository declares*): `contentType` (`MARKDOWN`), `conventionsPath` (the file in the source `GET /conventions` serves, e.g. `README.md`; no leading `/`), `skillsPath` (folder of the KB's skills, ending in `/`, served by `GET /skills`), `layout` (`OKF_V0_3`: the content follows the OKF v0.3 bundle layout, see Indexing), `links.exclude` (globs of documents whose links are not recorded), `git.contentRoot` (folder, e.g. `content/`: indexed and writable; only it and the mirror root are indexed, so generated HTML, `.ok/`, CI and README beside them are not), `git.mirrorRoot` (folder of read-only copies of other repositories' docs, e.g. `copies/`; neither root may lie inside the other; both end in `/`, no leading `/`), `git.exclude` (path prefixes skipped even under a root, e.g. `content/drafts/`), `git.extensions`. `git.repository` is `owner/name`, one of the repositories the App's installations cover, compared case-insensitively; a repository the App does not cover refuses. Unset, the App must cover exactly one repository. With a token it is required: a token has no installations to pick from. The name never appears in this repo or in deployment values: the deployment reads it from a secret |
| `indexer` | `enabled`, `intervalMs`, `initialDelayMs`, `fetchConcurrency`, `maxScheduledEmbeddings` (default 300) |
| `parser` | `timeoutMs` (default 10 s) and `maxHeapMb` (default 128) for one document (*Parsing*) |
| `search` | `defaultLimit`, `candidates` per leg, `rrfK`, `weights` (`fullText` default 0, `vector` default 1), `fullTextMatch` (`ANY` ORs the question's lexemes; `ALL` is `websearch_to_tsquery`) |
| `externalApis.OLLAMA` | Indexing: base URL, timeout, retry, circuit breaker. A batch of chunks on a CPU needs a long budget (60 s) |
| `externalApis.OLLAMA_SEARCH` | The same Ollama for a question at search time: a short timeout (5 s), no retry. Past it, search answers from full-text. A timeout does not trip the circuit breaker, so a slow Ollama costs every search this timeout |
| `auth.IDP` | Trusted issuers |
| `logger` | `@radoslavirha/tsed-logger` options: `level`, `requests.headers`, `requests.query`, `requests.ignorePaths`, … `requests.request` and `requests.response` are forced off in code — a value here is ignored |
| `health` | Health endpoint configuration (optional) |
| `otel` | OpenTelemetry exporters (optional) |

A cross-field mistake (a KB naming an undeclared model, a git KB with neither `git.github` nor `github`, a git KB on a token without `git.repository`) fails the boot. A missing content root, or roots inside one another, does not: they are judged when the settings of a commit are resolved.

### Adding a git knowledge base

A knowledge base in its own repository, its content under its content root. What goes in that repository, starting with the required `kb.yaml`: [Building a knowledge base](docs/building-a-knowledge-base.md).

1. Give it GitHub credentials with *Contents: write*, one of three ways:
   - **The same App:** install the existing App on that repository as well, and set `git.repository` on every knowledge base that App serves. Before that install, also set it on the ones already running: unset, they refuse an App covering two repositories.
   - **Its own App:** create one, install it on that repository and nothing else, and put it in the entry's `git.github`, its key from a secret. `git.repository` is then optional.
   - **A token, where no App can be installed:** a fine-grained personal access token on that repository only (*Contents: read and write*, *Metadata: read*), in `git.github` (or the root `github`) as `{ type: token, token: { source: file, path } }`, with `git.repository` set. Commits are authored by the token's owner. The token expires: rotate it in the secret before it does.
2. Add a `knowledgeBases[]` entry, with `git.repository` read from a secret, never written in values. The schema, the row and the index are created when migrations run (at boot in `APPLY`).
3. Set the content root in the repository (`.ok/config.yml` `content.dir`, or `contentRoot` in `kb.yaml`), and optionally `conventionsPath` in `kb.yaml` to the file that states its rules (e.g. `README.md`), so agents can read them before writing.
4. Make sure `kb.yaml` is on the branch: without a valid id the next step answers `503`.
5. Build it once, as an admin: `POST /reindex?kb=<id>&full=true`. A scheduled run skips a knowledge base that was never built.
6. For MCP clients, add an endpoint: see `mcp/knowledge-base-mcp/README.md`.

## Telemetry

| Metric | Attributes | Meaning |
|--------|------------|---------|
| `job.run.duration` / `job.run.items` / `job.run.skips` | `job.name=index_knowledge_bases` | One run; one item per knowledge base; `overrun` when another pod holds the lock |
| `knowledge_base.documents.indexed` | `knowledge_base.id`, `knowledge_base.document.change` (`upsert`\|`unchanged`\|`delete`) | Documents per run |
| `knowledge_base.chunks.embedded` | `knowledge_base.embedding.model`, `knowledge_base.embedding.outcome` | Chunks sent to the embedder |
| `knowledge_base.index.last_success` | `knowledge_base.id` | Unix seconds of the last successful run — `time() - x` is the index age |
| `knowledge_base.searches` | `knowledge_base.search.mode` (`vector`\|`hybrid`\|`fulltext`) | `fulltext` rising means the embedder is unreachable |
| `knowledge_base.rules.findings` | `knowledge_base.id` | Ways indexed documents break their KB's frontmatter schemas, counted each time such a document is indexed; above zero means someone pushed past the rules, or the rules changed |

Spans: `index knowledge bases` (root) › `index knowledge base` › `embed chunks`; Postgres queries (`@opentelemetry/instrumentation-pg`, parameters never recorded) and GitHub calls (`@opentelemetry/instrumentation-undici`) underneath.

Logs: one JSON line per request (`scope: HTTP_REQUEST`, `Request completed`, `Request failed` at `error` for `≥ 400`, or `Request aborted` at `warn` when the client disconnects before the answer is finished) with `reqId`, `method`, `url`, `status` (on an aborted request only when the headers were already sent), `duration`, `query` (the question is in `q`) and the request headers, credential headers (`authorization`, `cookie`, `x-api-key`, …) redacted. **No request or response body** — a response is knowledge-base content, and one `GET /search` line used to carry every snippet. Every line written while a request is handled names the verified caller: `principalSubject` (the token's `sub`, e.g. `ak-development-kb-mcp-client_credentials`), `principalKind` and `principalIssuer`. A `403` line has them, a `401` line does not. For a `401`, and for a `503` because the token could not be checked, a line `AUTH_REFUSED` says why ([`tsed-auth`](https://github.com/radoslavirha/toolkit-hub/blob/main/tsed/auth/README.md#what-a-refused-caller-sees-and-what-the-log-says)); its `detail` can name the issuer a refused token claims to have. A `403` has no line beside the one of the request. No token and no other claim is logged. Indexing runs log without a caller, `POST /reindex` ones and those a write starts included. A write logs `DOCUMENT_WRITTEN` (`knowledgeBase`, `id`, `commit`, `attempt`) or `DOCUMENT_WRITE_REFUSED` (`exists`), never the content. Reading a knowledge base's rules logs `KB_RULES_LOADED` (`knowledgeBase`, `commit`, `config`, `mappings`) or, at `warn`, `KB_RULES_INVALID` (`errors`), once per commit. An index run logs, at `warn`, `INDEXER_RULES_FINDINGS` (`knowledgeBase`, `externalId`, `commit`, `findings`: one `<schema file> <key>: <message>` string each) per document that breaks them, and `INDEXER_RUN_END_NOT_RECORDED` (`knowledgeBase`, `outcome`, `error`) when the end of a failed or interrupted run could not be stored: the status then shows no outcome until the next run.

## Health

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health/live` | Liveness. Always `200` — no dependency I/O |
| GET | `/health/ready` | Readiness. `503` when Postgres is unreachable or the pod is draining |
| GET | `/health` | Full report: `{ status, checks }` |

Checks: `postgres` (**critical**, a `SELECT 1`), `upstream-apis` (non-critical: the Ollama circuit breakers, of the requests and of their token exchange; `warn` while one is open, readiness stays `200` because search still answers full-text). GitHub has no check — an unreachable GitHub only delays indexing, and `/status` shows the failed run.

## Shared Packages

In this repo: `@radoslavirha/auth`, `@radoslavirha/tsed-auth`, `@radoslavirha/tsed-health`, `@radoslavirha/tsed-http-provider`, `@radoslavirha/otel`. From toolkit-hub: `@radoslavirha/tsed-common`, `@radoslavirha/tsed-configuration`, `@radoslavirha/tsed-logger`, `@radoslavirha/tsed-platform`, `@radoslavirha/tsed-swagger`, `@radoslavirha/utils`.
