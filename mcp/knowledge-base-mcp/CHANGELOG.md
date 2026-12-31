# knowledge-base

## 3.0.5

### Patch Changes

- [#697](https://github.com/radoslavirha/homelab-apps/pull/697) [`c547bd4`](https://github.com/radoslavirha/homelab-apps/commit/c547bd4d98ce4400ccf5dafd7a7c84bebb2a042e) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The shared packages come from GitHub Packages instead of this repository, without a change in behaviour.

## 3.0.4

### Patch Changes

- [#687](https://github.com/radoslavirha/homelab-apps/pull/687) [`fa72997`](https://github.com/radoslavirha/homelab-apps/commit/fa72997c24839836b089b596ba95d2e804f82654) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Move the knowledge-base-api calls of the tool handlers into services; the tools behave as before.

## 3.0.3

### Patch Changes

- [#683](https://github.com/radoslavirha/homelab-apps/pull/683) [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The app stops at boot, naming the key, when a value under `auth` could never verify a token: an unknown algorithm or an empty list of them, `HS*` for a JWKS, a public key that does not fit its algorithm, a JWKS address that is not `http` or `https`, a `timeoutMs` above 2147483647, an empty `rolesClaim`.

- [#683](https://github.com/radoslavirha/homelab-apps/pull/683) [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The app stops at boot, naming the key, when an enabled signal under `otel` has an exporter address that is not `http` or `https`, or has no path: the exporters use the address as it is and add no `/v1/traces`. The address of a disabled signal is not checked.

- [#683](https://github.com/radoslavirha/homelab-apps/pull/683) [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A decision that admits a caller by token has `claims`, the verified payload, and `PrincipalKind` has values as well as a type.
- Updated dependencies [[`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a), [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a), [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a), [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a), [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a), [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a)]:
  - @radoslavirha/auth@0.7.0
  - @radoslavirha/otel@0.8.0

## 3.0.2

### Patch Changes

- [#681](https://github.com/radoslavirha/homelab-apps/pull/681) [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456) Thanks [@radoslavirha](https://github.com/radoslavirha)! - An upstream call whose caller hung up is logged as the warning `Upstream HTTP request aborted`, and its error is passed on untranslated. Before, it was logged as a failure and became a 502 that said the external API could not be reached.

- [#681](https://github.com/radoslavirha/homelab-apps/pull/681) [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A crash ends the process with exit code 1, also when stopping the platform or flushing the telemetry fails or takes longer than 10 seconds. Before, a stop that failed called the crash handler again without end, and a crash ended with exit code 0.

- [#681](https://github.com/radoslavirha/homelab-apps/pull/681) [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A list in `params` repeats its key (`id=a&id=b`) and is no longer sent as `id[]=a`, which Ts.ED APIs do not read. `delete` takes a `body` in its options, and `@radoslavirha/tsed-http-provider` exports `AuthStrategy`.

- [#681](https://github.com/radoslavirha/homelab-apps/pull/681) [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `UpstreamFailure` reads the status and the body of the upstream's answer from a caught error, and tells a failed token request from a failed call.

- [#681](https://github.com/radoslavirha/homelab-apps/pull/681) [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `timeout.ms` has to be at least 1, and `timeout.ms` and `retry.backoffMs` at most 2147483647. A timeout of 0 refused every call, and Node fires a longer timer at once, so no such value ever worked.

- [#681](https://github.com/radoslavirha/homelab-apps/pull/681) [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The logged address of an upstream call has no query any more. Parameters written into the path are logged under `query` with the others and masked by the same `redactPaths`, so a credential in the path no longer reaches the log.
- Updated dependencies [[`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456), [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456), [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456), [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456), [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456), [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456)]:
  - @radoslavirha/tsed-http-provider@0.5.0
  - @radoslavirha/tsed-health@0.6.0

## 3.0.1

### Patch Changes

- [#678](https://github.com/radoslavirha/homelab-apps/pull/678) [`32d63b4`](https://github.com/radoslavirha/homelab-apps/commit/32d63b4db7835bcbc5cd0be91af1db1fec1e1807) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Remove dependencies that nothing in the app uses, among them `compression`, `cookie-parser` and `@tsed/platform-cache`. The apps behave as before.

- [#677](https://github.com/radoslavirha/homelab-apps/pull/677) [`064d4f4`](https://github.com/radoslavirha/homelab-apps/commit/064d4f45b6717d02008a8c7f0fc2d8f15f7b9fad) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `typescript` and `@radoslavirha/config-typescript` are dev dependencies, so the images no longer contain the TypeScript compiler.
- Updated dependencies [[`064d4f4`](https://github.com/radoslavirha/homelab-apps/commit/064d4f45b6717d02008a8c7f0fc2d8f15f7b9fad)]:
  - @radoslavirha/auth@0.6.4
  - @radoslavirha/tsed-health@0.5.1
  - @radoslavirha/tsed-http-provider@0.4.1

## 3.0.0

### Major Changes

- [#660](https://github.com/radoslavirha/homelab-apps/pull/660) [`cccbfe2`](https://github.com/radoslavirha/homelab-apps/commit/cccbfe2a2130d4b806053aed0aca3f682ac4e9cc) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `list` returns `id` and `title` only; `metadata: true` adds `version`, `url`, `metadata` and `computed`, which were always there before. An endpoint can keep places in a search for chosen documents (`mcpServers[].search.reserved`): a search without a `filter` then also returns them as `reserved`, beside `hits`.

### Patch Changes

- [#631](https://github.com/radoslavirha/homelab-apps/pull/631) [`414dc12`](https://github.com/radoslavirha/homelab-apps/commit/414dc12fca63530fad6c46e61b8c634a2ac02be7) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Build with tsdown instead of SWC. Behaviour does not change. The image no longer holds `@swc/helpers`.

- [#630](https://github.com/radoslavirha/homelab-apps/pull/630) [`43eedb6`](https://github.com/radoslavirha/homelab-apps/commit/43eedb649358fac536e45e660227bd1b51dc7abb) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `degraded()` of the HTTP provider names the external APIs whose circuit breaker is not closed. It replaces `breakers()`, `authBreakers()` and `breakerCheck`, so `health` no longer depends on `resilience`, and none of the four packages re-exports what `resilience` owns. `/health` answers as before.
- Updated dependencies [[`43eedb6`](https://github.com/radoslavirha/homelab-apps/commit/43eedb649358fac536e45e660227bd1b51dc7abb), [`414dc12`](https://github.com/radoslavirha/homelab-apps/commit/414dc12fca63530fad6c46e61b8c634a2ac02be7)]:
  - @radoslavirha/tsed-health@0.5.0
  - @radoslavirha/tsed-http-provider@0.4.0

## 2.3.0

### Minor Changes

- [#626](https://github.com/radoslavirha/homelab-apps/pull/626) [`9fd7bd0`](https://github.com/radoslavirha/homelab-apps/commit/9fd7bd0dec0a35e09ed2a4a52ec7fb683166d3b0) Thanks [@radoslavirha](https://github.com/radoslavirha)! - New reading tool `impact`: takes the ids of the documents an agent plans to change and lists every document that depends on them, directly or through others and across knowledge bases. A knowledge base that does not configure impact answers an error, never an empty list.

## 2.2.0

### Minor Changes

- [#608](https://github.com/radoslavirha/homelab-apps/pull/608) [`55de346`](https://github.com/radoslavirha/homelab-apps/commit/55de346a0f0a61dcb15e61bfa2259afed624c656) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Every error is answered with the same JSON object (`name`, `message`, `status`, `errors`), with `@radoslavirha/tsed-platform` 8.0.0. Without `errorDetails` an unexpected error answers name and message of its status, such as `INTERNAL_SERVER_ERROR`, instead of the text `InternalServerError`. A client that disconnects before the answer is finished is logged as `Request aborted` at `warn`.

- [#608](https://github.com/radoslavirha/homelab-apps/pull/608) [`55de346`](https://github.com/radoslavirha/homelab-apps/commit/55de346a0f0a61dcb15e61bfa2259afed624c656) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Reads the current document of a refused write from `data.current` of the answer. What the tools answer stays the same. With a knowledge-base-api older than 2.0.0 a refused write answers with its message only, without the document.

### Patch Changes

- [#620](https://github.com/radoslavirha/homelab-apps/pull/620) [`7cc4a60`](https://github.com/radoslavirha/homelab-apps/commit/7cc4a601f8dc1c059538c94ede84b2386a2a7da8) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A crash by a value that is not an `Error`, such as `Promise.reject()`, is logged with that value. Before, the log held a `TypeError` of the crash handler, or no message at all.

- [#612](https://github.com/radoslavirha/homelab-apps/pull/612) [`8fa335e`](https://github.com/radoslavirha/homelab-apps/commit/8fa335e4f4a2c6688233ec37777c893181aea42f) Thanks [@radoslavirha](https://github.com/radoslavirha)! - An error answer takes nothing from the answer of an upstream, with `@radoslavirha/tsed-platform` 8.0.2. An unexpected error of an HTTP client was answered with the upstream's status and headers and is a 500 now: in `knowledge-base-api`, a 401 or 403 of GitHub for a write became one of the API. An HTTP exception keeps its own name, `errors` and headers when another error caused it.
- Updated dependencies [[`7cc4a60`](https://github.com/radoslavirha/homelab-apps/commit/7cc4a601f8dc1c059538c94ede84b2386a2a7da8), [`7486539`](https://github.com/radoslavirha/homelab-apps/commit/7486539824fb63f8fbe9663d14a7f80777c2ce10), [`55de346`](https://github.com/radoslavirha/homelab-apps/commit/55de346a0f0a61dcb15e61bfa2259afed624c656)]:
  - @radoslavirha/tsed-health@0.4.0
  - @radoslavirha/tsed-http-provider@0.3.1
  - @radoslavirha/auth@0.6.3
  - @radoslavirha/otel@0.7.4

## 2.1.2

### Patch Changes

- Updated dependencies [[`b9e1ddd`](https://github.com/radoslavirha/homelab-apps/commit/b9e1dddb5a137da26daa2df95c9a001fd94347cb)]:
  - @radoslavirha/otel@0.7.3

## 2.1.1

### Patch Changes

- [#599](https://github.com/radoslavirha/homelab-apps/pull/599) [`e323180`](https://github.com/radoslavirha/homelab-apps/commit/e323180e678a80f76e9b7267f12f409b68182edf) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - `/health` reports an upstream as degraded while the circuit breaker of its token request is open.
- Updated dependencies [[`e323180`](https://github.com/radoslavirha/homelab-apps/commit/e323180e678a80f76e9b7267f12f409b68182edf), [`7023f47`](https://github.com/radoslavirha/homelab-apps/commit/7023f47fcd065127c341a762d5bbc26757aa5051)]:
  - @radoslavirha/tsed-http-provider@0.3.0
  - @radoslavirha/tsed-health@0.3.11

## 2.1.0

### Minor Changes

- [#591](https://github.com/radoslavirha/homelab-apps/pull/591) [`6c7619e`](https://github.com/radoslavirha/homelab-apps/commit/6c7619e5694e1f416971a12b3b29ea55cd2f9dfe) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update the toolkit-hub packages, among them `@radoslavirha/tsed-platform` 7.0.0 and `@radoslavirha/tsed-mongoose` 6.0.0, and axios 1.23.0. The new configuration key `errorDetails` (default `false`) puts message and stack into every error answer. Without it an unexpected error answers only `InternalServerError`, in local runs too. An error named `MongooseError` or `MongoError` answers 500 instead of 400, validation errors no longer repeat the rejected value, and an error in a log line gives name, message and stack only. `mongodb.enabled` is now required where MongoDB is configured.

### Patch Changes

- [#595](https://github.com/radoslavirha/homelab-apps/pull/595) [`81d3e13`](https://github.com/radoslavirha/homelab-apps/commit/81d3e13ad8c8562a559b3c2ade956e47b40ac2a7) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The headers configured for an HTTP provider belong to its own origin: a redirect to another origin is followed without them.
- Updated dependencies [[`81d3e13`](https://github.com/radoslavirha/homelab-apps/commit/81d3e13ad8c8562a559b3c2ade956e47b40ac2a7), [`6c7619e`](https://github.com/radoslavirha/homelab-apps/commit/6c7619e5694e1f416971a12b3b29ea55cd2f9dfe)]:
  - @radoslavirha/tsed-http-provider@0.2.19
  - @radoslavirha/auth@0.6.2
  - @radoslavirha/otel@0.7.2

## 2.0.3

### Patch Changes

- [#571](https://github.com/radoslavirha/homelab-apps/pull/571) [`0f05300`](https://github.com/radoslavirha/homelab-apps/commit/0f053007501d6307c582d737352f67f59a45baf5) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The default server instructions and the description of `write` no longer tell the agent to show the user every write and get their approval: when a write needs one is for the user's own rules. `delete` still asks.

## 2.0.2

### Patch Changes

- [#553](https://github.com/radoslavirha/homelab-apps/pull/553) [`a3741dc`](https://github.com/radoslavirha/homelab-apps/commit/a3741dcdc1cab56c7560ab700beae86888686d98) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - `links` no longer shows the title, frontmatter and computed fields of a document in a knowledge base the caller holds no reader role on.

- [#564](https://github.com/radoslavirha/homelab-apps/pull/564) [`6856fa9`](https://github.com/radoslavirha/homelab-apps/commit/6856fa9988899964e0b6372f30ba39dfc5b24412) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Build the image on `gcr.io/distroless/nodejs24-debian13:nonroot`. The Debian 12 tag no longer gets updates.

## 2.0.1

### Patch Changes

- [#557](https://github.com/radoslavirha/homelab-apps/pull/557) [`37515c0`](https://github.com/radoslavirha/homelab-apps/commit/37515c0542daba84c3bea92463966ead77b1b76c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies: the latest toolkit-hub packages, Ts.ED 8.53.2, mongoose 9.13.6 (security), OpenTelemetry JS 3.2 / 0.303, axios 1.22.0, jose 6.3.1, mqtt 5.18.1, `@modelcontextprotocol/server` 2.6.0, react-router-dom 7.18.8, vite 8.4.5 and other patch and minor releases. The refreshed lockfile also brings the fixed versions of hono, ws, cross-spawn and glob.
- Updated dependencies [[`37515c0`](https://github.com/radoslavirha/homelab-apps/commit/37515c0542daba84c3bea92463966ead77b1b76c)]:
  - @radoslavirha/auth@0.6.1
  - @radoslavirha/otel@0.7.1
  - @radoslavirha/tsed-health@0.3.10
  - @radoslavirha/tsed-http-provider@0.2.18

## 2.0.0

### Major Changes

- [#544](https://github.com/radoslavirha/homelab-apps/pull/544) [`c406f66`](https://github.com/radoslavirha/homelab-apps/commit/c406f66de8bd1deaa359ddd5d8ac208319ed1e4d) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The tool `graph` is renamed `link_audit`: it lists orphans, hubs and dead links, never the neighbours of a document (that is `links`). The old name is removed, with no alias.

### Minor Changes

- [#549](https://github.com/radoslavirha/homelab-apps/pull/549) [`8a1b051`](https://github.com/radoslavirha/homelab-apps/commit/8a1b051d7694b58285a543dc13ca03374c2303de) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Links carry the `title` of the document behind them, and with `include=metadata,computed` (MCP `links` input `metadata: true`) its metadata and computed values.

- [#543](https://github.com/radoslavirha/homelab-apps/pull/543) [`ddb3e41`](https://github.com/radoslavirha/homelab-apps/commit/ddb3e413e590d83c1a716da507092b7e6cdbad49) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The `graph` tool no longer lists a `type` per document: knowledge-base-api's graph nodes dropped `type` and `area`, so `documents[]` carries `id` and `title`.

## 1.6.0

### Minor Changes

- [#539](https://github.com/radoslavirha/homelab-apps/pull/539) [`3628caf`](https://github.com/radoslavirha/homelab-apps/commit/3628caf49e883b6dc8e360bf9bb1f69e707d87f2) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Serve the skills of each knowledge base over MCP (`skills/list`, `skills/get`, `skill://` resources) and speak MCP 2026-07-28 on the HTTP endpoint.

## 1.5.0

### Minor Changes

- [#524](https://github.com/radoslavirha/homelab-apps/pull/524) [`2e3439a`](https://github.com/radoslavirha/homelab-apps/commit/2e3439a305e020417a04d2c3fc224bf2b14075fe) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Add the `local-api-key` endpoint auth type, a workaround for deployments with no IdP: a static key per user as a bearer token, each user with their own roles. knowledge-base-api can be called with a key too (`externalApis.KNOWLEDGE_BASE_API.auth.strategy: api-key`).

### Patch Changes

- [#529](https://github.com/radoslavirha/homelab-apps/pull/529) [`cdd1962`](https://github.com/radoslavirha/homelab-apps/commit/cdd1962ec364da4064510ae0d96a58cd3eae0218) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Bump toolkit-hub packages to their latest releases: `@radoslavirha/tsed-logger` 0.8.2 (the logged error response body no longer carries the request query string), `@radoslavirha/tsed-configuration` 0.11.5, `@radoslavirha/tsed-platform` 6.0.11 and `@radoslavirha/tsed-swagger` 9.1.26.
- Updated dependencies [[`2e3439a`](https://github.com/radoslavirha/homelab-apps/commit/2e3439a305e020417a04d2c3fc224bf2b14075fe), [`cdd1962`](https://github.com/radoslavirha/homelab-apps/commit/cdd1962ec364da4064510ae0d96a58cd3eae0218)]:
  - @radoslavirha/auth@0.6.0
  - @radoslavirha/tsed-http-provider@0.2.17

## 1.4.0

### Minor Changes

- [#508](https://github.com/radoslavirha/homelab-apps/pull/508) [`0b305fa`](https://github.com/radoslavirha/homelab-apps/commit/0b305fa483a4bab2999491240aa973cd13818a35) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Add the `graph` tool: orphans, hubs and dead links of the knowledge base's link graph, as lists.

## 1.3.0

### Minor Changes

- [#502](https://github.com/radoslavirha/homelab-apps/pull/502) [`6d9bb55`](https://github.com/radoslavirha/homelab-apps/commit/6d9bb55b2660ecfe82862fdc0073596560529064) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `links` tool: a document's links, those written in it and those pointing at it.

## 1.2.0

### Minor Changes

- [#499](https://github.com/radoslavirha/homelab-apps/pull/499) [`16b7a56`](https://github.com/radoslavirha/homelab-apps/commit/16b7a566add1e1c5a59abb863237f119a85a7ab2) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The `conventions` tool returns the knowledge base's link `id`. Needs a knowledge-base-api that serves it.

### Patch Changes

- Updated dependencies [[`f749745`](https://github.com/radoslavirha/homelab-apps/commit/f7497451b918bef6acab8588d2fbedd7e562505a)]:
  - @radoslavirha/tsed-health@0.3.9

## 1.1.3

### Patch Changes

- [#495](https://github.com/radoslavirha/homelab-apps/pull/495) [`6a9bd08`](https://github.com/radoslavirha/homelab-apps/commit/6a9bd08401427a0cf6301770c3d437b0938c96f3) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Bump toolkit-hub packages to their latest releases: `@radoslavirha/tsed-platform` 6.0.9 (Ts.ED TRACE/DEBUG lines are dropped from the logger bridge), `@radoslavirha/tsed-mongoose` 5.1.6, `@radoslavirha/tsed-configuration` 0.11.4, `@radoslavirha/tsed-swagger` 9.1.24, and `@radoslavirha/config-vitest` 0.6.0 for tests.

## 1.1.2

### Patch Changes

- [`454cf90`](https://github.com/radoslavirha/homelab-apps/commit/454cf90b32881fd1a751439c5897a5d48b272c1a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Docs: why knowledge-base-api checks one audience for every knowledge base while each knowledge-base-mcp endpoint checks its knowledge base's own, and that both check the same per-knowledge-base roles.

## 1.1.1

### Patch Changes

- [#482](https://github.com/radoslavirha/homelab-apps/pull/482) [`dd0f8df`](https://github.com/radoslavirha/homelab-apps/commit/dd0f8dfe7161877528a8f1157852619a062c7d04) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Tool descriptions no longer say a write is "one commit" or that "git history" keeps a deleted document: the source decides.

## 1.1.0

### Minor Changes

- [#476](https://github.com/radoslavirha/homelab-apps/pull/476) [`af76ffb`](https://github.com/radoslavirha/homelab-apps/commit/af76ffb0c49d2213af7196883dc3391b51c7257c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `search` hits carry the document's frontmatter as `metadata`, next to `computed`, so an agent can judge a hit's `type`, `status` or `superseded_by` without reading it.

### Patch Changes

- [`391df4b`](https://github.com/radoslavirha/homelab-apps/commit/391df4bb048c940e4b28d1d649d3e656f6b18696) Thanks [@radoslavirha](https://github.com/radoslavirha)! - READMEs carry YAML frontmatter: `type`, `description`, `tags` and `component`.

- [#477](https://github.com/radoslavirha/homelab-apps/pull/477) [`5be211f`](https://github.com/radoslavirha/homelab-apps/commit/5be211f080f519fa3bca411a275e88f85e3e1952) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Docs match 1.0.0: index and write flow diagrams, per-knowledge-base Authentik roles, `unauthenticated` auth, and a `list` prefix example that names no folder.

- [#474](https://github.com/radoslavirha/homelab-apps/pull/474) [`3630635`](https://github.com/radoslavirha/homelab-apps/commit/3630635ff3fe2bed4154aaa6115180f879c0ba4c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Filter examples in the OpenAPI docs and MCP error messages use `type:` instead of the retired `area:raw` / `area:work` values.

- [#479](https://github.com/radoslavirha/homelab-apps/pull/479) [`442387c`](https://github.com/radoslavirha/homelab-apps/commit/442387cea15b2f840072a23b9ceeffe519bed6ae) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A mirrored doc's `repos` comes from its frontmatter, which the mirror writes, no longer from its path: `computed` holds `area` only. A full reindex moves existing rows.

## 1.0.0

### Major Changes

- [#467](https://github.com/radoslavirha/homelab-apps/pull/467) [`1d01d67`](https://github.com/radoslavirha/homelab-apps/commit/1d01d678177446c926eeea478928d206a25d49b0) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Writing tools are generic: `write` creates (no `version`) or rewrites any `.md` path under the knowledge base's content root, at any depth, and `delete` removes one. `write_document`, `delete_document` and `create_note` are removed. `search`, `list` and `read` return the API's `computed` fields (`area`, `repos`, …) beside `metadata`, which is now the frontmatter as written.

## 0.11.0

### Minor Changes

- [#461](https://github.com/radoslavirha/homelab-apps/pull/461) [`7280b6e`](https://github.com/radoslavirha/homelab-apps/commit/7280b6eaa983e16263ebe31a6fd29674379878ca) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `mcpServers[].auth.roles` accepts a list of IdP roles per level as well as one string, through `@radoslavirha/auth`'s role mapping.

- [#458](https://github.com/radoslavirha/homelab-apps/pull/458) [`01f0d5b`](https://github.com/radoslavirha/homelab-apps/commit/01f0d5b7a7aa7eea276f6326ea58e1b1600001f6) Thanks [@radoslavirha](https://github.com/radoslavirha)! - New reader tool `list`: every document of the endpoint's knowledge base by metadata `filter` and id `prefix`, a page at a time with `nextCursor`, no content — complete, unlike `search`. Needs knowledge-base-api with `GET /documents/list`.

### Patch Changes

- [#461](https://github.com/radoslavirha/homelab-apps/pull/461) [`7280b6e`](https://github.com/radoslavirha/homelab-apps/commit/7280b6eaa983e16263ebe31a6fd29674379878ca) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Internal: helpers moved from exported functions into classes, and callers moved to the class-based `@radoslavirha/auth` / `@radoslavirha/tsed-auth` API. No behaviour change.

- [#460](https://github.com/radoslavirha/homelab-apps/pull/460) [`bbc2b11`](https://github.com/radoslavirha/homelab-apps/commit/bbc2b11a79f42c9f5cfbbe16797b2a53c93331ef) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update `@radoslavirha/tsed-logger` to 0.8.0, `config-typescript` to 1.2.0, `config-vitest` to 0.5.0, `tsed-common` to 0.7.4, `tsed-platform` to 6.0.7, `tsed-configuration` to 0.11.2, `tsed-swagger` to 9.1.22 and `tsed-mongoose` to 5.1.5. Ts.ED packages now build with decorator metadata (`design:paramtypes`), and specs compile with Vite's Oxc transform instead of SWC. knowledge-base-api's `LoggerProvider` passes its `metaProvider` inside the single `Logger` options object.

- [#461](https://github.com/radoslavirha/homelab-apps/pull/461) [`7280b6e`](https://github.com/radoslavirha/homelab-apps/commit/7280b6eaa983e16263ebe31a6fd29674379878ca) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update toolkit-hub: `tsed-configuration` 0.11.3, `tsed-logger` 0.8.1, `tsed-platform` 6.0.8, `tsed-swagger` 9.1.23.
- Updated dependencies [[`7280b6e`](https://github.com/radoslavirha/homelab-apps/commit/7280b6eaa983e16263ebe31a6fd29674379878ca), [`7280b6e`](https://github.com/radoslavirha/homelab-apps/commit/7280b6eaa983e16263ebe31a6fd29674379878ca), [`bbc2b11`](https://github.com/radoslavirha/homelab-apps/commit/bbc2b11a79f42c9f5cfbbe16797b2a53c93331ef)]:
  - @radoslavirha/auth@0.5.0
  - @radoslavirha/tsed-health@0.3.8
  - @radoslavirha/tsed-http-provider@0.2.16

## 0.10.2

### Patch Changes

- [#452](https://github.com/radoslavirha/homelab-apps/pull/452) [`2c01cef`](https://github.com/radoslavirha/homelab-apps/commit/2c01cef22a41cb1d4ef47374510d15ec2e2a9fa2) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update `@radoslavirha/tsed-configuration` to 0.11.1, `@radoslavirha/tsed-platform` to 6.0.6 and `@radoslavirha/tsed-swagger` to 9.1.21. In `CONFIGURATION.md`, every nested object, union and union variant is now its own closed `<details>` block, indented under its parent, and a union is printed in full wherever it occurs instead of pointing back to an earlier copy.

## 0.10.1

### Patch Changes

- [`d4e8f21`](https://github.com/radoslavirha/homelab-apps/commit/d4e8f210912ac3b2fcbe40ed8b3cbbf0db0d6b2b) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update `@radoslavirha/tsed-configuration` to 0.11.0, `@radoslavirha/tsed-platform` to 6.0.5 and `@radoslavirha/tsed-swagger` to 9.1.20. `CONFIGURATION.md` now collapses alternative configurations and per-entry blocks (e.g. each `externalApis` entry) into `<details>` sections.

## 0.10.0

### Minor Changes

- [#448](https://github.com/radoslavirha/homelab-apps/pull/448) [`96471fd`](https://github.com/radoslavirha/homelab-apps/commit/96471fde91d5ba77f14a63e91929d062cd3cc3a4) Thanks [@radoslavirha](https://github.com/radoslavirha)! - **Breaking config change:** `mcpServers` is now a list of endpoints instead of a map keyed by `UPPER_SNAKE_CASE` names. Each entry's `name` identifies the endpoint in logs, refusals and auth, and must be unique, like `path`. The old map shape is refused at boot, so the homelab values must switch to the list in the same deploy.

### Patch Changes

- [#446](https://github.com/radoslavirha/homelab-apps/pull/446) [`3b5d95e`](https://github.com/radoslavirha/homelab-apps/commit/3b5d95e48cb28f2073110a76052932fd42febe84) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Ship `CONFIGURATION.md`, a configuration reference generated from the config schema and pinned by a test, and update dependencies: the latest toolkit-hub packages (`@radoslavirha/tsed-configuration` 0.10.0, `@radoslavirha/utils` 0.11.0, `@radoslavirha/tsed-logger` 0.7.11 and patch releases), Ts.ED 8.46, mongoose 9.12 and other patch/minor releases.

- [#449](https://github.com/radoslavirha/homelab-apps/pull/449) [`3539f97`](https://github.com/radoslavirha/homelab-apps/commit/3539f9729aa84585a240da181eb847619123d9c1) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Upgrade OpenTelemetry JS to 3.x (SDK 3.1, experimental 0.301): `@opentelemetry/sdk-trace` replaces `sdk-trace-node`, and resources now also carry `os.*` and `service.instance.id`.

- [#449](https://github.com/radoslavirha/homelab-apps/pull/449) [`3539f97`](https://github.com/radoslavirha/homelab-apps/commit/3539f9729aa84585a240da181eb847619123d9c1) Thanks [@radoslavirha](https://github.com/radoslavirha)! - New `otel.resourceAttributes` config key: extra resource attributes (string, number or boolean) on every span, metric and log record. `service.name` and `service.version` stay app-owned and are rejected.
- Updated dependencies [[`3b5d95e`](https://github.com/radoslavirha/homelab-apps/commit/3b5d95e48cb28f2073110a76052932fd42febe84), [`3539f97`](https://github.com/radoslavirha/homelab-apps/commit/3539f9729aa84585a240da181eb847619123d9c1), [`3539f97`](https://github.com/radoslavirha/homelab-apps/commit/3539f9729aa84585a240da181eb847619123d9c1)]:
  - @radoslavirha/auth@0.4.1
  - @radoslavirha/tsed-http-provider@0.2.15
  - @radoslavirha/otel@0.7.0
  - @radoslavirha/tsed-health@0.3.7

## 0.9.0

### Minor Changes

- [#444](https://github.com/radoslavirha/homelab-apps/pull/444) [`72e2860`](https://github.com/radoslavirha/homelab-apps/commit/72e2860b51938592d2fc4321de6ada646531f36a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Search settings per endpoint: an optional `mcpServers.<KEY>.search` block sets the default and maximum `limit`, the embedding model and the RRF weights sent to knowledge-base-api, so a model or a blend can be tried through config and a restart. The `search` tool's `limit` now accepts up to 50, lowered to the endpoint's `maxLimit` (default 50).

## 0.8.0

### Minor Changes

- [#441](https://github.com/radoslavirha/homelab-apps/pull/441) [`2f75807`](https://github.com/radoslavirha/homelab-apps/commit/2f758077dd6cf5d0f80421708d6c5aa3de55519e) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `tools/list` shows a caller only the tools its roles allow: a reader sees `search`, `read` and `conventions`, an editor all six. A hidden tool called anyway answers `Tool <name> not found`; the per-tool role check stays.

### Patch Changes

- [#442](https://github.com/radoslavirha/homelab-apps/pull/442) [`418555e`](https://github.com/radoslavirha/homelab-apps/commit/418555eca8bdf0cd019821fb3d904d0d2e5f07f0) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Log a `401` carrying a `WWW-Authenticate` challenge at `info`, so the login discovery every new MCP client makes no longer counts as an error.

## 0.7.0

### Minor Changes

- [#433](https://github.com/radoslavirha/homelab-apps/pull/433) [`d963d9c`](https://github.com/radoslavirha/homelab-apps/commit/d963d9c9f054bea2673ff29127576b65077ca31f) Thanks [@radoslavirha](https://github.com/radoslavirha)! - New read-only `conventions` tool returns the knowledge base's own rules, and every endpoint sends MCP server `instructions` (new optional `mcpServers.<KEY>.instructions`, with a generic default) telling agents to call it before writing or preparing files. `write_document` now spells out the frontmatter it requires, including the allowed `status` values.

- [#436](https://github.com/radoslavirha/homelab-apps/pull/436) [`279f41d`](https://github.com/radoslavirha/homelab-apps/commit/279f41d237e0d190a16e4daf9013ae151b958daa) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Endpoints choose their auth type with `mcpServers.<key>.auth.type`; `oauth` stays the default, so existing configs parse unchanged.

### Patch Changes

- Updated dependencies [[`0c4b327`](https://github.com/radoslavirha/homelab-apps/commit/0c4b3276fcf804b8f90ec09616c66d326dc10410)]:
  - @radoslavirha/auth@0.4.0

## 0.6.0

### Minor Changes

- [#430](https://github.com/radoslavirha/homelab-apps/pull/430) [`70bdcd6`](https://github.com/radoslavirha/homelab-apps/commit/70bdcd612002ed6763de427bc748d3a95e0d1fef) Thanks [@radoslavirha](https://github.com/radoslavirha)! - MCP endpoints come from config alone: `mcpServers` takes any number of `UPPER_SNAKE_CASE` keys (at least one), and the fixed `McpServer` enum is gone.

## 0.5.0

### Minor Changes

- [#426](https://github.com/radoslavirha/homelab-apps/pull/426) [`ad19d7e`](https://github.com/radoslavirha/homelab-apps/commit/ad19d7e942418238d06e5d1a8182974f98c9409f) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Add the `LOXONE_KB` endpoint, serving a second knowledge base with the same tools. The config now requires a `mcpServers.LOXONE_KB` entry.

## 0.4.2

### Patch Changes

- [#405](https://github.com/radoslavirha/homelab-apps/pull/405) [`a9ed347`](https://github.com/radoslavirha/homelab-apps/commit/a9ed347bebcfad93ac160c7a881c4f72022187d4) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - The request log no longer writes tool-call arguments (documents, and any secret the API refuses) at info.

- [#409](https://github.com/radoslavirha/homelab-apps/pull/409) [`3f1536c`](https://github.com/radoslavirha/homelab-apps/commit/3f1536c9e215d704e9db82ed1f9e5b485ca28d8f) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - A refusal of the server's own client by the token endpoint is no longer reported to the agent as its own bad input.

- [#418](https://github.com/radoslavirha/homelab-apps/pull/418) [`9b284cd`](https://github.com/radoslavirha/homelab-apps/commit/9b284cda876b89ff4485fa4cd5901be851e61dfe) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Tool descriptions no longer assume the homelab repositories, since every endpoint shares them. A test now runs two endpoints in one app.
- Updated dependencies [[`7b3d6bb`](https://github.com/radoslavirha/homelab-apps/commit/7b3d6bb2d9895c4dd7136b6391fb51f588b39247)]:
  - @radoslavirha/tsed-http-provider@0.2.14

## 0.4.1

### Patch Changes

- [#402](https://github.com/radoslavirha/homelab-apps/pull/402) [`e108147`](https://github.com/radoslavirha/homelab-apps/commit/e108147df23ae2606812a2fdd711280f0aba81b1) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `create_note`, `write_document` and `delete_document` are sent to knowledge-base-api once, never retried. A write that failed with a 5xx may already have committed, and its replay reported "already exists", "no longer exists" or "has changed" for a write that succeeded ([#392](https://github.com/radoslavirha/homelab-apps/issues/392)). The tool descriptions now say to read before retrying after a server error as well as after a timeout.
- Updated dependencies []:
  - @radoslavirha/tsed-http-provider@0.2.13
  - @radoslavirha/tsed-health@0.3.6

## 0.4.0

### Minor Changes

- [#399](https://github.com/radoslavirha/homelab-apps/pull/399) [`76028c3`](https://github.com/radoslavirha/homelab-apps/commit/76028c37b51235ae712c5fe4fccbd9a4349e3d04) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Renamed from `knowledge-base` to `knowledge-base-mcp` (folder, package, image `ghcr.io/radoslavirha/knowledge-base-mcp`). The `/development` endpoint's Authentik application is now `knowledge-base-mcp-development` and the shared login client `knowledge-base-mcp-clients`, so `auth.issuer`, `auth.audience` and `auth.roles` change with the deployment's config.

### Patch Changes

- [#366](https://github.com/radoslavirha/homelab-apps/pull/366) [`e2dbd20`](https://github.com/radoslavirha/homelab-apps/commit/e2dbd206d214bac1ae2cce11fc10288fa8a2c7d0) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - /health now reports `warn` while the knowledge-base-api circuit breaker is open.

- [#382](https://github.com/radoslavirha/homelab-apps/pull/382) [`44a0427`](https://github.com/radoslavirha/homelab-apps/commit/44a0427edd97d124853731ba98af7064214bf050) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - A malformed `search` filter is reported to the agent as its own mistake (400) instead of a bad gateway.

- [#397](https://github.com/radoslavirha/homelab-apps/pull/397) [`98c1be3`](https://github.com/radoslavirha/homelab-apps/commit/98c1be31a88c54694ca2292c8b68b418733b871f) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The write tools' descriptions say that after a timeout the write may have landed, so the agent reads the document before retrying.
- Updated dependencies []:
  - @radoslavirha/tsed-http-provider@0.2.12
  - @radoslavirha/tsed-health@0.3.5

## 0.3.0

### Minor Changes

- [#390](https://github.com/radoslavirha/homelab-apps/pull/390) [`3f4f829`](https://github.com/radoslavirha/homelab-apps/commit/3f4f829f795c31cc8100c78585c12f60a2fafa63) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Add the writing tools `create_note`, `write_document` and `delete_document` (editor level), each one commit made for the signed-in user through knowledge-base-api; `read` returns the document's `version`. Upstream client is now `knowledge-base-mcp`.

## 0.2.1

### Patch Changes

- [#360](https://github.com/radoslavirha/homelab-apps/pull/360) [`99a42f3`](https://github.com/radoslavirha/homelab-apps/commit/99a42f3602ed508ddb45bfc72b475e6b8421bdf8) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Tool calls on an MCP endpoint URL typed in another case (e.g. /Development) now reach the endpoint instead of failing; config paths differing only in case are refused at boot.
- Updated dependencies []:
  - @radoslavirha/tsed-http-provider@0.2.11

## 0.2.0

### Minor Changes

- [#343](https://github.com/radoslavirha/homelab-apps/pull/343) [`a78b9d8`](https://github.com/radoslavirha/homelab-apps/commit/a78b9d819f5ee53a09e6d48d5d7729798f301253) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Sign-in through Authentik: every MCP endpoint is an OAuth resource server with a required `auth` block, and each tool declares the least role it needs. An endpoint is its knowledge base — `search` and `read` no longer take `kb`, and `list_knowledge_bases` is gone. First release deployed to production (`mcp.example.com/kb/development`).

### Patch Changes

- Updated dependencies []:
  - @radoslavirha/tsed-health@0.3.4

## 0.1.1

### Patch Changes

- Updated dependencies [[`099d0cd`](https://github.com/radoslavirha/homelab-apps/commit/099d0cd52cbb08f3bc850569b2fd5e6ab9b31f4b)]:
  - @radoslavirha/otel@0.6.5
  - @radoslavirha/tsed-health@0.3.3
  - @radoslavirha/tsed-http-provider@0.2.10
