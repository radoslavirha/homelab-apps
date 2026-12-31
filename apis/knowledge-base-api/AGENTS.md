# Instructions

What the API does, and how search, indexing, writing, rules and skills behave: [README.md](./README.md). What a knowledge
base puts in its repository: [Building a knowledge base](docs/building-a-knowledge-base.md). Below is what has to stay
true when the code changes.

It is the only holder of the database login: an MCP adapter or a chat filter goes through the API.

## Never in code

- **No repository name, neither here nor in deployment values:** both are public. `git.repository` comes from a secret, and
  a refusal leaves the name out as well, because the error of a run is recorded with the run.
- **No IdP role name.** Each knowledge base maps `READER`, `EDITOR` and `ADMIN` to roles in `knowledgeBases[].roles`,
  without defaults. No controller has `@RequireRoles`: `KnowledgeBaseAccessService` checks the level a route needs. Levels
  have no order. A knowledge base in which the caller holds no level answers the same `404` as a missing one.
- **No folder name, no frontmatter key and no rule of one knowledge base.** Those come from its repository.

## Sources

- **`SourceAdapter` is the seam:** everything after it knows nothing of git. Its `writer`, `file`, `folders` and `settings` are
  optional. A route that needs `writer` or `folders` answers `501` without it, and a source without `file` is not served,
  because its `kb.yaml` cannot be read.
- **Settings are resolved for each revision.** Read `contentType`, `layout`, the roots, `exclude`, `links.exclude` and the
  like from `KnowledgeBaseSettingsService`, never from `knowledgeBases[]`. A new one needs its key in `KbYamlSettingsSchema`,
  and no config fallback when it describes the content, as `impact.keys` does.
- **A knowledge base has two ids:** `knowledgeBases[].id` is the local handle, the link id is `id` in `kb.yaml`. A route
  resolves knowledge bases with `KnowledgeBaseAccessService.serving`, not `resolve`, so that one without a valid link id is
  `503`. `/status` stays open to it.
- `GET /conventions` reads the source live, not the index. Unset is `200` with nulls, so that `404` keeps meaning "no such
  readable knowledge base".
- Skills are files, not documents: never indexed and never written through the API.

## Rules of a knowledge base

- **Schemas are checked by ajv in strict mode, not by Zod's `z.fromJSONSchema`:** that one drops typos, keywords without a
  type and `required` names without a property schema silently, and throws on `if`/`then`.
- `JsonSchemaValidator` imports nothing from the app, so that it can move to `@radoslavirha/tsed-common`.
- A broken rule is an entry in `/status`, never a failed run. A write is refused on a finding, an index run only reports it.

## Indexing and search

- **The order in a run matters:** documents, deletions, cursor, embeddings. After a crash the run repeats from the old
  cursor, and an embedder that is down leaves chunks pending.
- **A new step in a run takes the abort signal,** and hands it to each outgoing call. Without it a deploy during a run ends in
  the hard shutdown deadline.
- **The body of a document is scanned and parsed in the child process only,** through `ParserProcessService`, because the
  work grows with the text. The server itself parses only the frontmatter. `src/parserProcess.ts` imports no configuration,
  logger or telemetry; `parserProcess.spec.ts` enforces it.
- **Only a `DocumentParseError` skips a document.** An abort, a shutdown or a parser that does not start is not the
  document's fault.
- **Scheduled runs are incremental only.** A first build and a large backlog need `POST /reindex`, because a full embed
  takes the Ollama node for about 25 minutes and evicts its chat model.
- One run at a time across pods, by a Postgres advisory lock. `POST /reindex` on a pod that finds it taken answers `409`,
  not a `202` for a run that never happens.
- **Chunks and questions are embedded through `EmbeddingService` only,** so that both get the template of the model. A
  changed template changes every vector: add a new model entry instead of editing one.
- A change to the output of `MarkdownChunkerService` or `LinkExtractorService` raises its `VERSION`. That is what makes the
  next run process the stored documents again.
- **Search degrades, it does not fail,** when the question cannot be embedded. Only Postgres decides readiness.
- Change the default `search.weights` only after measuring with `scripts/evaluate-search.mjs`. The questions for it live with
  the knowledge base, not here.

## Writing

- **A write never touches the index.** It commits to the source and starts an incremental run, so that the index has one
  writer. `DocumentWriteService` is the only way to a source's writer.
- **`version` is the source's own revision, and the source checks it.** Never send the live one instead of the caller's:
  the last writer would win.
- Mappers go one way, source to storage to response, unlike in the other APIs: nothing maps a response or a request back.
- `On-Behalf-Of` is checked in code, because Ts.ED does not validate header parameters by `@Pattern`. It reaches the commit
  message, so it must never hold a newline.
- **Only a service may name somebody else in it.** A person writes as their token's `sub`, so that nobody signs a commit
  with another name. A new caller that writes for others needs `subjectKind: "service"` on its trusted issuer.

## Logs

- **No body and no token in the request log.** A response is content of a knowledge base. `LoggerProvider` forces both body
  options off and names the caller. Never add a claim beyond the three that the README lists.
- A run that a request starts leaves the async context, so that it does not log as that caller
  (`IndexingLoopService.trigger`).

## Migrations and tests

- Migrations are TypeScript, because a `.sql` file would not reach the image.
- `src/cli.ts` imports only what the command needs ([why](https://github.com/radoslavirha/toolkit-hub/blob/main/tsed/migrations/README.md)). `cli.spec.ts` enforces it.
- **Unit specs need Docker too:** `setupDatabase.ts` gives every test file a migrated database of its own.
- Every external system has a fake in `src/test/`. `FakeGitHubEndpoint` checks blob SHAs as GitHub does.
