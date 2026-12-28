# Instructions

What the server does, its tools, sign-in and configuration: [README.md](./README.md). Below is what has to stay true when
the code changes. Why it is so is in the private knowledge base (`knowledge-base` skill): search it for
`development-kb-mcp` before you change something that looks odd.

## Endpoints

- **An endpoint is an entry in `mcpServers`, and no code names one.** A branch for one endpoint would make the next one a code
  change. That is why it is a list without an enum, unlike `ExternalApi`. A tool finds its endpoint by the request path
  (`McpEndpointService`).
- **A caller never names a knowledge base.** No tool takes a `kb`: handlers ask `McpEndpointService.knowledgeBase()`. Without
  it the API would search every knowledge base this server may read. A new audience is a new endpoint.
- **How an endpoint searches is its config, never an argument of a tool.** `SearchService` always sends both weights, so that
  those of the API never decide. All endpoints share `SearchInput`, so its `limit` has the cap of the API and no default.
- **Which documents get the reserved places of a search is config too** (`search.reserved.filter`). They are a list of their
  own, because scores of two searches cannot be compared. When their search fails, the whole search fails: an answer without
  them would read as "there are none".
- **Tools and default instructions stay generic:** this repository is public. They name no folder and no frontmatter key.
  Instructions are config and never fetched at start, so that the server starts without the API.
- The link id comes from the API (`conventions`), never from config, and is not in the server instructions, where it could
  disagree.

## Tools

- A tool is a class exported from `src/tools/index.ts`; there is no other list. It calls a handler, as a controller does. An
  agent decides by its `@Description` whether to call it: write it for that reader.
- **Every tool has `@RequireRole(KnowledgeBaseRole.<level>)`,** and a spec fails without it. Reading tools take `Reader`,
  writing ones `Editor`. Levels have no order: each endpoint maps them to roles in `auth.roles`.
- **A tool that returns anything from another knowledge base checks the caller's role on it,** as `links` does with
  `KnowledgeBaseAccessService`. The API cannot: its caller is this server, which reads all of them. That a link exists stays
  visible on purpose.
- **An output string that may be empty takes `@MinLength(0)`.** `@Required()` alone adds `minLength: 1`, and the SDK then
  rejects the whole result. `@Allow('')` is no fix: platform-mcp fails on it at start.
- **No output model has a `content` property at the top.** platform-mcp takes such a result for a finished one and drops the
  structured content. `read` returns `markdown` for that reason.
- `metadata` (as written) and `computed` (derived by the API) are never merged.
- Writing tools set `readOnlyHint: false`, the deleting one `destructiveHint: true`. Only `delete` tells the agent to ask the
  user. Whether a write needs a yes is the user's own rule, and a server that says otherwise contradicts it in each session.

## Sign-in

- `McpTokenVerifier` decides, not the guard of `tsed-auth`: that one guards controllers, and an MCP endpoint is none.
  Unreachable keys are a `server_error`, a missing role is a `403`. Neither may become a `401`.
- `RoleFilteredMcpModule` shows a caller only the tools of its levels, and `RoleInterceptor` checks again at the call. The
  filter relies on platform-mcp reading `settings.tools` after it has set `req.auth`. The integration specs on `tools/list`
  catch a change there.
- `scopes` must include `profile` and `roles`. Without `profile` Authentik issues the bare client id as `aud`, and every token
  is refused.
- The resource identifier is `publicURL` plus the `path` of the endpoint, never derived from `Host`.
- `LoggerProvider` logs the `401` with a challenge at `info`, because every new client starts with one and alerts watch the
  error rate. It leans on internals of the logger package; `LoggerProvider.integration.spec.ts` catches a change.

## Calls to the API

- **Never forward the caller's token.** The server uses its own. The person is named in `On-Behalf-Of`, from the verified
  token's `sub`, never from an argument.
- **A write is sent once** (`retry: false`). One that failed may have been committed, and a replay would answer `409` or
  `404` for a write that succeeded.
- **No code that refreshes tokens.** `token-exchange` in http-provider fetches a new one on `401`. A cache that knows the
  expiry would belong there.
- platform-mcp keeps only the message of an exception. So a write handler returns a `409` as a finished `isError` result with
  the `current` document (`UpstreamErrorService.refusal`).

## Dependencies and skills

- **`@modelcontextprotocol/server` stays a direct dependency.** `@tsed/platform-mcp` accepts any `>=2.0.0`, and pnpm resolved
  it to a version that the transport cannot load.
- Skills come from the endpoint (`KnowledgeBaseSkillSource`), not from a tool, and need `modernProtocol: true`. The SDK drops
  an entry whose digest is not `sha256:` and 64 hex characters. So a skill missing from `skills/list` is first a problem
  of the digest or the frontmatter, not of a role.
- Deployed to production only: the knowledge bases exist there alone.
