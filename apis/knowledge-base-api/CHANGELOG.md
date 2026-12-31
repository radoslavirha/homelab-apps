# knowledge-base-api

## 2.0.5

### Patch Changes

- [#695](https://github.com/radoslavirha/homelab-apps/pull/695) [`9e74326`](https://github.com/radoslavirha/homelab-apps/commit/9e74326e816320c6843865243164776b471b6475) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - An indexing run stopped by a deploy now shows as `INTERRUPTED` in the status, instead of as a run that never finished.

- [#697](https://github.com/radoslavirha/homelab-apps/pull/697) [`c547bd4`](https://github.com/radoslavirha/homelab-apps/commit/c547bd4d98ce4400ccf5dafd7a7c84bebb2a042e) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The shared packages come from GitHub Packages instead of this repository, without a change in behaviour.

## 2.0.4

### Patch Changes

- [#683](https://github.com/radoslavirha/homelab-apps/pull/683) [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A 401 has the `WWW-Authenticate` header, and the log says why a caller was refused: `AUTH_REFUSED` with the methods, the reason and its detail, `AUTH_FORBIDDEN` with the subject and the required roles. `AuthenticationService` logs `AUTH_CONFIG` at start itself, through the app's `@radoslavirha/tsed-logger`, which is a peer now. `@Authenticate` takes at least one method, and `auth.verifications` counts a request once, also on a route with several methods.

- [#683](https://github.com/radoslavirha/homelab-apps/pull/683) [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The app stops at boot, naming the key, when a value under `auth` could never verify a token: an unknown algorithm or an empty list of them, `HS*` for a JWKS, a public key that does not fit its algorithm, a JWKS address that is not `http` or `https`, a `timeoutMs` above 2147483647, an empty `rolesClaim`.

- [#683](https://github.com/radoslavirha/homelab-apps/pull/683) [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `MeterInstruments` creates the instruments of a meter once per meter provider, so that metrics are recorded also when the first use comes before the SDK starts. `@opentelemetry/api` is only a peer of `@radoslavirha/otel` and `@radoslavirha/auth`: the app installs it.

- [#683](https://github.com/radoslavirha/homelab-apps/pull/683) [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Each migration engine has its own `events`, so `createMigrator()` takes no argument, and a missing migrations folder is a warning at boot in every app. `MigrationApplier` runs and logs migrations and reconcilers for the boot step and the command, and `PostgresSession` opens the database session of both. A run whose database goes away fails with the error of the migration and exit code 1.

- [#683](https://github.com/radoslavirha/homelab-apps/pull/683) [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The app stops at boot, naming the key, when an enabled signal under `otel` has an exporter address that is not `http` or `https`, or has no path: the exporters use the address as it is and add no `/v1/traces`. The address of a disabled signal is not checked.

- [#683](https://github.com/radoslavirha/homelab-apps/pull/683) [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A decision that admits a caller by token has `claims`, the verified payload, and `PrincipalKind` has values as well as a type.
- Updated dependencies [[`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a), [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a), [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a), [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a), [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a), [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a), [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a)]:
  - @radoslavirha/auth@0.7.0
  - @radoslavirha/tsed-auth@0.7.0
  - @radoslavirha/otel@0.8.0
  - @radoslavirha/tsed-migrations@0.5.0

## 2.0.3

### Patch Changes

- [#681](https://github.com/radoslavirha/homelab-apps/pull/681) [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456) Thanks [@radoslavirha](https://github.com/radoslavirha)! - An upstream call whose caller hung up is logged as the warning `Upstream HTTP request aborted`, and its error is passed on untranslated. Before, it was logged as a failure and became a 502 that said the external API could not be reached.

- [#681](https://github.com/radoslavirha/homelab-apps/pull/681) [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A crash ends the process with exit code 1, also when stopping the platform or flushing the telemetry fails or takes longer than 10 seconds. Before, a stop that failed called the crash handler again without end, and a crash ended with exit code 0.

- [#681](https://github.com/radoslavirha/homelab-apps/pull/681) [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `timeout.ms` has to be at least 1, and `timeout.ms` and `retry.backoffMs` at most 2147483647. A timeout of 0 refused every call, and Node fires a longer timer at once, so no such value ever worked.

- [#681](https://github.com/radoslavirha/homelab-apps/pull/681) [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The logged address of an upstream call has no query any more. Parameters written into the path are logged under `query` with the others and masked by the same `redactPaths`, so a credential in the path no longer reaches the log.
- Updated dependencies [[`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456), [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456), [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456), [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456), [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456), [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456)]:
  - @radoslavirha/tsed-http-provider@0.5.0
  - @radoslavirha/tsed-health@0.6.0

## 2.0.2

### Patch Changes

- [#678](https://github.com/radoslavirha/homelab-apps/pull/678) [`32d63b4`](https://github.com/radoslavirha/homelab-apps/commit/32d63b4db7835bcbc5cd0be91af1db1fec1e1807) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Remove dependencies that nothing in the app uses, among them `compression`, `cookie-parser` and `@tsed/platform-cache`. The apps behave as before.

- [#677](https://github.com/radoslavirha/homelab-apps/pull/677) [`064d4f4`](https://github.com/radoslavirha/homelab-apps/commit/064d4f45b6717d02008a8c7f0fc2d8f15f7b9fad) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `typescript` and `@radoslavirha/config-typescript` are dev dependencies, so the images no longer contain the TypeScript compiler.
- Updated dependencies [[`064d4f4`](https://github.com/radoslavirha/homelab-apps/commit/064d4f45b6717d02008a8c7f0fc2d8f15f7b9fad), [`32d63b4`](https://github.com/radoslavirha/homelab-apps/commit/32d63b4db7835bcbc5cd0be91af1db1fec1e1807)]:
  - @radoslavirha/auth@0.6.4
  - @radoslavirha/tsed-auth@0.6.0
  - @radoslavirha/tsed-health@0.5.1
  - @radoslavirha/tsed-http-provider@0.4.1
  - @radoslavirha/tsed-migrations@0.4.7

## 2.0.1

### Patch Changes

- [#631](https://github.com/radoslavirha/homelab-apps/pull/631) [`414dc12`](https://github.com/radoslavirha/homelab-apps/commit/414dc12fca63530fad6c46e61b8c634a2ac02be7) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Build with tsdown instead of SWC. Behaviour does not change. The image no longer holds `@swc/helpers`.

- [#630](https://github.com/radoslavirha/homelab-apps/pull/630) [`43eedb6`](https://github.com/radoslavirha/homelab-apps/commit/43eedb649358fac536e45e660227bd1b51dc7abb) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `degraded()` of the HTTP provider names the external APIs whose circuit breaker is not closed. It replaces `breakers()`, `authBreakers()` and `breakerCheck`, so `health` no longer depends on `resilience`, and none of the four packages re-exports what `resilience` owns. `/health` answers as before.
- Updated dependencies [[`43eedb6`](https://github.com/radoslavirha/homelab-apps/commit/43eedb649358fac536e45e660227bd1b51dc7abb), [`2dd7f45`](https://github.com/radoslavirha/homelab-apps/commit/2dd7f45d1ccf54f654e0f33df124d4f8217890b0), [`414dc12`](https://github.com/radoslavirha/homelab-apps/commit/414dc12fca63530fad6c46e61b8c634a2ac02be7), [`ce2d1e5`](https://github.com/radoslavirha/homelab-apps/commit/ce2d1e57ce1c1534b6db5902dfc7c60f22310343)]:
  - @radoslavirha/tsed-health@0.5.0
  - @radoslavirha/tsed-http-provider@0.4.0
  - @radoslavirha/tsed-migrations@0.4.6
  - @radoslavirha/tsed-auth@0.5.6

## 2.0.0

### Major Changes

- [#608](https://github.com/radoslavirha/homelab-apps/pull/608) [`55de346`](https://github.com/radoslavirha/homelab-apps/commit/55de346a0f0a61dcb15e61bfa2259afed624c656) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A `409` of `PUT` and `DELETE /documents` carries the document as the source holds it now in `data.current` (`content`, `version`), described in OpenAPI, instead of an entry named `CURRENT` in `errors`. `data.current` is `null` when a create is refused although the document does not exist.

### Minor Changes

- [#625](https://github.com/radoslavirha/homelab-apps/pull/625) [`c66acf8`](https://github.com/radoslavirha/homelab-apps/commit/c66acf8421657fa66cab3f4fdb5570f45f8fe5af) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `GET /documents/impact` lists every document that depends on the given ones, directly or through others and across knowledge bases. A knowledge base turns it on by naming the frontmatter keys that hold a document's dependencies (`impact.keys` in `kb.yaml`); they are indexed as links and may be written as `[[folder/doc]]`. A query parameter repeated more than 20 times is no longer misread, which also affected `filter` of `GET /documents/graph`.

- [#611](https://github.com/radoslavirha/homelab-apps/pull/611) [`757dc70`](https://github.com/radoslavirha/homelab-apps/commit/757dc70adf170ed9abe5f29c6eb1dbd27a71eeaf) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The token formats of providers that a write is refused for come from `@secretlint/core` instead of a list of our own, so many more are known. The refusal names the rule, such as `a known secret format (github)`. No longer refused, unless a word such as `api_key:` stands before them: dummy values that are no real token, `sk-` followed by hex digits only, a few other `sk-` keys of a provider without a rule, and old Slack session tokens (`xoxs-`).

- [#608](https://github.com/radoslavirha/homelab-apps/pull/608) [`55de346`](https://github.com/radoslavirha/homelab-apps/commit/55de346a0f0a61dcb15e61bfa2259afed624c656) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Every error is answered with the same JSON object (`name`, `message`, `status`, `errors`), with `@radoslavirha/tsed-platform` 8.0.0. Without `errorDetails` an unexpected error answers name and message of its status, such as `INTERNAL_SERVER_ERROR`, instead of the text `InternalServerError`. A client that disconnects before the answer is finished is logged as `Request aborted` at `warn`.

### Patch Changes

- [#608](https://github.com/radoslavirha/homelab-apps/pull/608) [`55de346`](https://github.com/radoslavirha/homelab-apps/commit/55de346a0f0a61dcb15e61bfa2259afed624c656) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The 400 for a missing request body, or one that is not valid JSON, says what is wrong with it.

- [#620](https://github.com/radoslavirha/homelab-apps/pull/620) [`7cc4a60`](https://github.com/radoslavirha/homelab-apps/commit/7cc4a601f8dc1c059538c94ede84b2386a2a7da8) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A crash by a value that is not an `Error`, such as `Promise.reject()`, is logged with that value. Before, the log held a `TypeError` of the crash handler, or no message at all.

- [#617](https://github.com/radoslavirha/homelab-apps/pull/617) [`cf978ea`](https://github.com/radoslavirha/homelab-apps/commit/cf978ea961270b8c1c24861d64f0a3e11158602d) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - A document with a very long link URL no longer fails every index run of its knowledge base.

- [#610](https://github.com/radoslavirha/homelab-apps/pull/610) [`7486539`](https://github.com/radoslavirha/homelab-apps/commit/7486539824fb63f8fbe9663d14a7f80777c2ce10) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Logs `INDEXER_RUN_END_NOT_RECORDED` at `warn` when the end of a failed or interrupted indexing run cannot be stored. The run goes on with the next knowledge base as before.

- [#589](https://github.com/radoslavirha/homelab-apps/pull/589) [`96e6bec`](https://github.com/radoslavirha/homelab-apps/commit/96e6becfed8dd766c7c35109aca23abc7c8300bf) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update `@radoslavirha/tsed-swagger` to 9.2.4. Swagger UI shows the "Select a definition" dropdown when an API has more than one document: in `miot-bridge-api` you can switch between `api` and `commands`.

- [#612](https://github.com/radoslavirha/homelab-apps/pull/612) [`8fa335e`](https://github.com/radoslavirha/homelab-apps/commit/8fa335e4f4a2c6688233ec37777c893181aea42f) Thanks [@radoslavirha](https://github.com/radoslavirha)! - An error answer takes nothing from the answer of an upstream, with `@radoslavirha/tsed-platform` 8.0.2. An unexpected error of an HTTP client was answered with the upstream's status and headers and is a 500 now: in `knowledge-base-api`, a 401 or 403 of GitHub for a write became one of the API. An HTTP exception keeps its own name, `errors` and headers when another error caused it.

- [#620](https://github.com/radoslavirha/homelab-apps/pull/620) [`7cc4a60`](https://github.com/radoslavirha/homelab-apps/commit/7cc4a601f8dc1c059538c94ede84b2386a2a7da8) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `migrate up` logs a warning with the path when the migrations folder does not exist.
- Updated dependencies [[`7cc4a60`](https://github.com/radoslavirha/homelab-apps/commit/7cc4a601f8dc1c059538c94ede84b2386a2a7da8), [`7486539`](https://github.com/radoslavirha/homelab-apps/commit/7486539824fb63f8fbe9663d14a7f80777c2ce10), [`7cc4a60`](https://github.com/radoslavirha/homelab-apps/commit/7cc4a601f8dc1c059538c94ede84b2386a2a7da8), [`55de346`](https://github.com/radoslavirha/homelab-apps/commit/55de346a0f0a61dcb15e61bfa2259afed624c656), [`96e6bec`](https://github.com/radoslavirha/homelab-apps/commit/96e6becfed8dd766c7c35109aca23abc7c8300bf)]:
  - @radoslavirha/tsed-health@0.4.0
  - @radoslavirha/tsed-http-provider@0.3.1
  - @radoslavirha/tsed-migrations@0.4.5
  - @radoslavirha/auth@0.6.3
  - @radoslavirha/otel@0.7.4
  - @radoslavirha/tsed-auth@0.5.5

## 1.13.2

### Patch Changes

- Updated dependencies [[`b9e1ddd`](https://github.com/radoslavirha/homelab-apps/commit/b9e1dddb5a137da26daa2df95c9a001fd94347cb)]:
  - @radoslavirha/otel@0.7.3

## 1.13.1

### Patch Changes

- [#406](https://github.com/radoslavirha/homelab-apps/pull/406) [`9464df6`](https://github.com/radoslavirha/homelab-apps/commit/9464df6681a81be66ba524afac3e7be290e9449e) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - A GitHub contents write that committed but answered 5xx or timed out is no longer replayed and reported as a 409/404.

- [#599](https://github.com/radoslavirha/homelab-apps/pull/599) [`e323180`](https://github.com/radoslavirha/homelab-apps/commit/e323180e678a80f76e9b7267f12f409b68182edf) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - `/health` reports an upstream as degraded while the circuit breaker of its token request is open.

- [#577](https://github.com/radoslavirha/homelab-apps/pull/577) [`c84daf1`](https://github.com/radoslavirha/homelab-apps/commit/c84daf1ae78efe92348c100a9908317af2eeac2c) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - List knowledge bases without their `git` block, instead of answering `500`, while a repository cannot be looked up on GitHub.
- Updated dependencies [[`e323180`](https://github.com/radoslavirha/homelab-apps/commit/e323180e678a80f76e9b7267f12f409b68182edf), [`7023f47`](https://github.com/radoslavirha/homelab-apps/commit/7023f47fcd065127c341a762d5bbc26757aa5051)]:
  - @radoslavirha/tsed-http-provider@0.3.0
  - @radoslavirha/tsed-health@0.3.11

## 1.13.0

### Minor Changes

- [#593](https://github.com/radoslavirha/homelab-apps/pull/593) [`8be941e`](https://github.com/radoslavirha/homelab-apps/commit/8be941e0bbd2aefc0e8c2c7607875cffebb863d0) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Documents are parsed in a child process with a time and a memory limit (`parser.timeoutMs`, `parser.maxHeapMb`). A write of a document that takes too long to parse is refused with `400`, an index run skips it and goes on.

- [#591](https://github.com/radoslavirha/homelab-apps/pull/591) [`6c7619e`](https://github.com/radoslavirha/homelab-apps/commit/6c7619e5694e1f416971a12b3b29ea55cd2f9dfe) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update the toolkit-hub packages, among them `@radoslavirha/tsed-platform` 7.0.0 and `@radoslavirha/tsed-mongoose` 6.0.0, and axios 1.23.0. The new configuration key `errorDetails` (default `false`) puts message and stack into every error answer. Without it an unexpected error answers only `InternalServerError`, in local runs too. An error named `MongooseError` or `MongoError` answers 500 instead of 400, validation errors no longer repeat the rejected value, and an error in a log line gives name, message and stack only. `mongodb.enabled` is now required where MongoDB is configured.

- [#594](https://github.com/radoslavirha/homelab-apps/pull/594) [`af584c4`](https://github.com/radoslavirha/homelab-apps/commit/af584c47e277e18c9d60d98d37b1a7771448b3ea) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A person can write and delete documents without the `On-Behalf-Of` header: the commit names the `sub` of their token. A service (`subjectKind: "service"` on its trusted issuer) still sends the header. A person who sends another name than their own gets `403`.

### Patch Changes

- [#595](https://github.com/radoslavirha/homelab-apps/pull/595) [`81d3e13`](https://github.com/radoslavirha/homelab-apps/commit/81d3e13ad8c8562a559b3c2ade956e47b40ac2a7) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The headers configured for an HTTP provider belong to its own origin: a redirect to another origin is followed without them.
- Updated dependencies [[`81d3e13`](https://github.com/radoslavirha/homelab-apps/commit/81d3e13ad8c8562a559b3c2ade956e47b40ac2a7), [`6c7619e`](https://github.com/radoslavirha/homelab-apps/commit/6c7619e5694e1f416971a12b3b29ea55cd2f9dfe)]:
  - @radoslavirha/tsed-http-provider@0.2.19
  - @radoslavirha/auth@0.6.2
  - @radoslavirha/otel@0.7.2
  - @radoslavirha/tsed-auth@0.5.4
  - @radoslavirha/tsed-migrations@0.4.4

## 1.12.2

### Patch Changes

- [#564](https://github.com/radoslavirha/homelab-apps/pull/564) [`6856fa9`](https://github.com/radoslavirha/homelab-apps/commit/6856fa9988899964e0b6372f30ba39dfc5b24412) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Build the image on `gcr.io/distroless/nodejs24-debian13:nonroot`. The Debian 12 tag no longer gets updates.

## 1.12.1

### Patch Changes

- [#557](https://github.com/radoslavirha/homelab-apps/pull/557) [`37515c0`](https://github.com/radoslavirha/homelab-apps/commit/37515c0542daba84c3bea92463966ead77b1b76c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies: the latest toolkit-hub packages, Ts.ED 8.53.2, mongoose 9.13.6 (security), OpenTelemetry JS 3.2 / 0.303, axios 1.22.0, jose 6.3.1, mqtt 5.18.1, `@modelcontextprotocol/server` 2.6.0, react-router-dom 7.18.8, vite 8.4.5 and other patch and minor releases. The refreshed lockfile also brings the fixed versions of hono, ws, cross-spawn and glob.
- Updated dependencies [[`37515c0`](https://github.com/radoslavirha/homelab-apps/commit/37515c0542daba84c3bea92463966ead77b1b76c)]:
  - @radoslavirha/auth@0.6.1
  - @radoslavirha/otel@0.7.1
  - @radoslavirha/tsed-auth@0.5.3
  - @radoslavirha/tsed-health@0.3.10
  - @radoslavirha/tsed-http-provider@0.2.18
  - @radoslavirha/tsed-migrations@0.4.3

## 1.12.0

### Minor Changes

- [#542](https://github.com/radoslavirha/homelab-apps/pull/542) [`4696519`](https://github.com/radoslavirha/homelab-apps/commit/4696519109133226fc349e54d3590b385b34101b) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The link graph drops `include=snippet`: nothing asked for it, and it read the frontmatter `description` key. An unknown `include` is `400`.

- [#543](https://github.com/radoslavirha/homelab-apps/pull/543) [`ddb3e41`](https://github.com/radoslavirha/homelab-apps/commit/ddb3e413e590d83c1a716da507092b7e6cdbad49) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Graph nodes no longer carry `type` and `area`; `include=metadata` returns the frontmatter and the new `include=computed` the computed fields, so a caller reads any key from them. `GET /documents/facets` lists the keys and values of both, and `GET /documents/graph` takes a repeatable `filter`.

- [#549](https://github.com/radoslavirha/homelab-apps/pull/549) [`8a1b051`](https://github.com/radoslavirha/homelab-apps/commit/8a1b051d7694b58285a543dc13ca03374c2303de) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Links carry the `title` of the document behind them, and with `include=metadata,computed` (MCP `links` input `metadata: true`) its metadata and computed values.

## 1.11.0

### Minor Changes

- [#535](https://github.com/radoslavirha/homelab-apps/pull/535) [`4379f04`](https://github.com/radoslavirha/homelab-apps/commit/4379f04488274825c273d257bea4f1d40efc796f) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A knowledge base can keep skills in one folder, named by `skillsPath` in `kb.yaml` (or `knowledgeBases[]`): `GET /skills` lists them and `GET /skills/file` returns one of their files. Nothing under that folder is indexed or written through the API.

## 1.10.0

### Minor Changes

- [#532](https://github.com/radoslavirha/homelab-apps/pull/532) [`cffb498`](https://github.com/radoslavirha/homelab-apps/commit/cffb4987a20c01558ec24d71f36c8091fb030af7) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `links.exclude` in `kb.yaml` (or `knowledgeBases[]`): globs of documents that are indexed and searched but record no links, e.g. changelogs.

## 1.9.0

### Minor Changes

- [#524](https://github.com/radoslavirha/homelab-apps/pull/524) [`2e3439a`](https://github.com/radoslavirha/homelab-apps/commit/2e3439a305e020417a04d2c3fc224bf2b14075fe) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Accept `auth.IDP.type: local-api-key`, a workaround for deployments with no IdP: a static key per user as a bearer token, each user with their own roles. A write without `On-Behalf-Of` is then for the user the key belongs to.

- [#528](https://github.com/radoslavirha/homelab-apps/pull/528) [`88bd4b9`](https://github.com/radoslavirha/homelab-apps/commit/88bd4b9aa736fa029a497a35ae569ee6e69b38d0) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `GET /documents/graph` takes `include=external`: each URL the documents link to is a node of kind `external`, linked from the documents citing it. `kb` is now optional on a graph node; without the include the response is as before.

- [#527](https://github.com/radoslavirha/homelab-apps/pull/527) [`884dc6b`](https://github.com/radoslavirha/homelab-apps/commit/884dc6be5889006c326c05575eff2f2b2bfe106c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A knowledge base's repository declares the settings of its content: `kb.yaml` (`contentType`, `layout: OKF`, `conventionsPath`, `contentRoot`, `mirror.root`, `exclude`, `extensions`) and `.ok/config.yml` `content.dir`. The API config is the fallback and `git.contentRoot` is now optional. A `content.dir` that differs from `git.contentRoot` no longer fails the index run.

- [#526](https://github.com/radoslavirha/homelab-apps/pull/526) [`496ff45`](https://github.com/radoslavirha/homelab-apps/commit/496ff45ecb9c5bdb11bf5e001ae3b58bae2e6ba5) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A mirrored document's computed `area` is now the first folder under the mirror root (the repository it came from) instead of the mirror root's own name. Run `POST /reindex?full=true` once to update documents already indexed.

### Patch Changes

- [#457](https://github.com/radoslavirha/homelab-apps/pull/457) [`33dab26`](https://github.com/radoslavirha/homelab-apps/commit/33dab2678d4c05d372035ffe323f9e514e9fa6dc) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - A write to one knowledge base no longer postpones the scheduled indexing run of the others.

- [#528](https://github.com/radoslavirha/homelab-apps/pull/528) [`88bd4b9`](https://github.com/radoslavirha/homelab-apps/commit/88bd4b9aa736fa029a497a35ae569ee6e69b38d0) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Files named `_history.md` are no longer indexed. The first index run after the upgrade lists every knowledge base in full and removes the ones already stored.

- [#529](https://github.com/radoslavirha/homelab-apps/pull/529) [`cdd1962`](https://github.com/radoslavirha/homelab-apps/commit/cdd1962ec364da4064510ae0d96a58cd3eae0218) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Bump toolkit-hub packages to their latest releases: `@radoslavirha/tsed-logger` 0.8.2 (the logged error response body no longer carries the request query string), `@radoslavirha/tsed-configuration` 0.11.5, `@radoslavirha/tsed-platform` 6.0.11 and `@radoslavirha/tsed-swagger` 9.1.26.
- Updated dependencies [[`2e3439a`](https://github.com/radoslavirha/homelab-apps/commit/2e3439a305e020417a04d2c3fc224bf2b14075fe), [`cdd1962`](https://github.com/radoslavirha/homelab-apps/commit/cdd1962ec364da4064510ae0d96a58cd3eae0218)]:
  - @radoslavirha/auth@0.6.0
  - @radoslavirha/tsed-auth@0.5.2
  - @radoslavirha/tsed-http-provider@0.2.17
  - @radoslavirha/tsed-migrations@0.4.2

## 1.8.2

### Patch Changes

- [#520](https://github.com/radoslavirha/homelab-apps/pull/520) [`86ef65a`](https://github.com/radoslavirha/homelab-apps/commit/86ef65aa74f70747d6b60501db2f4e2b841f2a8e) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update `@radoslavirha/knowledge-base-links` to 0.2.0.

## 1.8.1

### Patch Changes

- [#518](https://github.com/radoslavirha/homelab-apps/pull/518) [`e7dda13`](https://github.com/radoslavirha/homelab-apps/commit/e7dda132f7b01c862950f6c9a437f6766526b505) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Parse and resolve document links with `@radoslavirha/knowledge-base-links`.

## 1.8.0

### Minor Changes

- [#510](https://github.com/radoslavirha/homelab-apps/pull/510) [`2167b88`](https://github.com/radoslavirha/homelab-apps/commit/2167b885b79ed5e7feaaa2f8d694b3545809677b) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `GET /knowledge-bases` lists the knowledge bases the caller may read: level, layout and source, with the web page, branch and content root of a `GIT` one.

## 1.7.0

### Minor Changes

- [#508](https://github.com/radoslavirha/homelab-apps/pull/508) [`0b305fa`](https://github.com/radoslavirha/homelab-apps/commit/0b305fa483a4bab2999491240aa973cd13818a35) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Add `GET /documents/graph`: the links between documents as a graph of nodes and links, with orphans and hubs; a knowledge base the caller may not read shows as one opaque node.

## 1.6.0

### Minor Changes

- [#506](https://github.com/radoslavirha/homelab-apps/pull/506) [`d3720f2`](https://github.com/radoslavirha/homelab-apps/commit/d3720f2ccee0dca21db35a719c15361083eb61b2) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Chunk markdown from the mdast parser: setext headings cut sections, headings inside HTML, lists or quotes do not, and a blank line inside an HTML block or indented code no longer splits a chunk. A `chunks_version` column re-chunks documents chunked by an older chunker on the next scheduled run; unchanged chunks keep their embeddings.

## 1.5.1

### Patch Changes

- [#505](https://github.com/radoslavirha/homelab-apps/pull/505) [`bc5712b`](https://github.com/radoslavirha/homelab-apps/commit/bc5712b6f8afc293f4d4870c2fdaf53ad0ae41b2) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Scheduled indexing no longer skips a built knowledge base whose cursor a migration cleared: "never indexed" now means no cursor and no successful run, so the next scheduled run lists it in full instead of waiting for `POST /reindex`.

- [#503](https://github.com/radoslavirha/homelab-apps/pull/503) [`645185e`](https://github.com/radoslavirha/homelab-apps/commit/645185ea3c5085dd03dc7cf1dc890485b0b11c1f) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A document skipped for a NUL byte no longer makes every indexing run relist the whole knowledge base: its stored row gets the current links version.

## 1.5.0

### Minor Changes

- [#502](https://github.com/radoslavirha/homelab-apps/pull/502) [`6d9bb55`](https://github.com/radoslavirha/homelab-apps/commit/6d9bb55b2660ecfe82862fdc0073596560529064) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The index run of a knowledge base fails when `content.dir` of its `.ok/config.yml` differs from `git.contentRoot`.

- [#502](https://github.com/radoslavirha/homelab-apps/pull/502) [`6d9bb55`](https://github.com/radoslavirha/homelab-apps/commit/6d9bb55b2660ecfe82862fdc0073596560529064) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `GET /documents/links` answers a document's links: those written in it, and those pointing at it from any knowledge base.

### Patch Changes

- [#500](https://github.com/radoslavirha/homelab-apps/pull/500) [`642cb7e`](https://github.com/radoslavirha/homelab-apps/commit/642cb7efa98e97414075901a6a127ecfc3265d15) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A database error reading the indexed cursor is no longer reported as an unreadable `kb.yaml` (`503`); it propagates as itself.

## 1.4.0

### Minor Changes

- [#499](https://github.com/radoslavirha/homelab-apps/pull/499) [`16b7a56`](https://github.com/radoslavirha/homelab-apps/commit/16b7a566add1e1c5a59abb863237f119a85a7ab2) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A knowledge base declares its id in `kb.yaml` at its source root; one without a valid id answers 503, and `GET /conventions` returns the id. Add `kb.yaml` to every knowledge base before deploying.

### Patch Changes

- Updated dependencies [[`f749745`](https://github.com/radoslavirha/homelab-apps/commit/f7497451b918bef6acab8588d2fbedd7e562505a)]:
  - @radoslavirha/tsed-health@0.3.9
  - @radoslavirha/tsed-migrations@0.4.1

## 1.3.2

### Patch Changes

- [#495](https://github.com/radoslavirha/homelab-apps/pull/495) [`6a9bd08`](https://github.com/radoslavirha/homelab-apps/commit/6a9bd08401427a0cf6301770c3d437b0938c96f3) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Bump toolkit-hub packages to their latest releases: `@radoslavirha/tsed-platform` 6.0.9 (Ts.ED TRACE/DEBUG lines are dropped from the logger bridge), `@radoslavirha/tsed-mongoose` 5.1.6, `@radoslavirha/tsed-configuration` 0.11.4, `@radoslavirha/tsed-swagger` 9.1.24, and `@radoslavirha/config-vitest` 0.6.0 for tests.
- Updated dependencies [[`6a9bd08`](https://github.com/radoslavirha/homelab-apps/commit/6a9bd08401427a0cf6301770c3d437b0938c96f3)]:
  - @radoslavirha/tsed-auth@0.5.1

## 1.3.1

### Patch Changes

- [#493](https://github.com/radoslavirha/homelab-apps/pull/493) [`29006fd`](https://github.com/radoslavirha/homelab-apps/commit/29006fd481c271364e2eeb5355b6913ed1d85b6d) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The `migrate up` command runs on `MigrationCommandRunner` from `@radoslavirha/tsed-migrations` and logs through a command logger built from `config.logger` alone; knowledge-base-api's command no longer loads the auth provider.
- Updated dependencies [[`29006fd`](https://github.com/radoslavirha/homelab-apps/commit/29006fd481c271364e2eeb5355b6913ed1d85b6d), [`29006fd`](https://github.com/radoslavirha/homelab-apps/commit/29006fd481c271364e2eeb5355b6913ed1d85b6d)]:
  - @radoslavirha/tsed-migrations@0.4.0

## 1.3.0

### Minor Changes

- [#492](https://github.com/radoslavirha/homelab-apps/pull/492) [`ea03094`](https://github.com/radoslavirha/homelab-apps/commit/ea030942477be1484a243cbf3ceec765edc09b39) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Add the `migrate up` command entry point (`dist/cli.js`): applies pending migrations, then each model's HNSW index and each knowledge base's row, for a migration Job.

- [#489](https://github.com/radoslavirha/homelab-apps/pull/489) [`d7a7372`](https://github.com/radoslavirha/homelab-apps/commit/d7a7372c9757cb1e1f0269b86db43602413baefe) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Migrations run through `@radoslavirha/tsed-migrations`: a boot step applies or verifies them (`migrations.mode`), and reconcilers create the model indexes and knowledge base rows.

## 1.2.1

### Patch Changes

- [`454cf90`](https://github.com/radoslavirha/homelab-apps/commit/454cf90b32881fd1a751439c5897a5d48b272c1a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Docs: why knowledge-base-api checks one audience for every knowledge base while each knowledge-base-mcp endpoint checks its knowledge base's own, and that both check the same per-knowledge-base roles.

## 1.2.0

### Minor Changes

- [#482](https://github.com/radoslavirha/homelab-apps/pull/482) [`dd0f8df`](https://github.com/radoslavirha/homelab-apps/commit/dd0f8dfe7161877528a8f1157852619a062c7d04) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Source-neutral knowledge bases: `layout: OKF_V0_3` replaces `okf: true`, the git settings sit in their own config schema, and sources report their own revision, roots and write notes. `/status` shows `layout`.

## 1.1.0

### Minor Changes

- [#479](https://github.com/radoslavirha/homelab-apps/pull/479) [`442387c`](https://github.com/radoslavirha/homelab-apps/commit/442387cea15b2f840072a23b9ceeffe519bed6ae) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A mirrored doc's `repos` comes from its frontmatter, which the mirror writes, no longer from its path: `computed` holds `area` only. A full reindex moves existing rows.

### Patch Changes

- [`391df4b`](https://github.com/radoslavirha/homelab-apps/commit/391df4bb048c940e4b28d1d649d3e656f6b18696) Thanks [@radoslavirha](https://github.com/radoslavirha)! - READMEs carry YAML frontmatter: `type`, `description`, `tags` and `component`.

- [#477](https://github.com/radoslavirha/homelab-apps/pull/477) [`5be211f`](https://github.com/radoslavirha/homelab-apps/commit/5be211f080f519fa3bca411a275e88f85e3e1952) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Docs match 1.0.0: index and write flow diagrams, per-knowledge-base Authentik roles, `unauthenticated` auth, and a `list` prefix example that names no folder.

- [#474](https://github.com/radoslavirha/homelab-apps/pull/474) [`3630635`](https://github.com/radoslavirha/homelab-apps/commit/3630635ff3fe2bed4154aaa6115180f879c0ba4c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Filter examples in the OpenAPI docs and MCP error messages use `type:` instead of the retired `area:raw` / `area:work` values.

## 1.0.0

### Major Changes

- [#472](https://github.com/radoslavirha/homelab-apps/pull/472) [`77ee522`](https://github.com/radoslavirha/homelab-apps/commit/77ee52246a3fc5673f04436c3ba07ed71eb169c4) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Search demotes by the OKF v0.3 lifecycle keys (§5.4) in every knowledge base: a document with `status: deprecated`, or with a non-empty `superseded_by` (a path or a list), is moved to the end of the results. The document `superseded_by` names is not demoted. `status: abandoned` and `supersedes` no longer demote anything.

- [#466](https://github.com/radoslavirha/homelab-apps/pull/466) [`1df1cf5`](https://github.com/radoslavirha/homelab-apps/commit/1df1cf5e84c730d26c861822048f95416bb6d327) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `git.contentRoot` is required on every knowledge base and `git.include` is gone: a knowledge base is indexed from its content root and optional mirror root only, minus `exclude`, and a config without a content root fails at boot. `POST /notes` is removed; write notes with `PUT /documents` under the content root. Computed `area` and `repos` come only from the roots.

### Minor Changes

- [#462](https://github.com/radoslavirha/homelab-apps/pull/462) [`c9451c4`](https://github.com/radoslavirha/homelab-apps/commit/c9451c480351cf2f2e82d546f5f7421850ffa258) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Computed `area` and `repos` live in their own `computed` field and no longer overwrite the frontmatter; filters match either, and the title prefers the frontmatter `title` over the first H1.

- [#464](https://github.com/radoslavirha/homelab-apps/pull/464) [`e62552f`](https://github.com/radoslavirha/homelab-apps/commit/e62552f04cce4e862138291fb21d3cc7652293f8) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Optional `git.contentRoot` and `git.mirrorRoot` per knowledge base: when a content root is set, only it and the mirror root are indexed and `include` is ignored; `GET /status` shows both roots.

- [#465](https://github.com/radoslavirha/homelab-apps/pull/465) [`48dcfc7`](https://github.com/radoslavirha/homelab-apps/commit/48dcfc70340bc5b68ac8898a80bd87f951fbd250) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Writes are generic: a knowledge base with `git.contentRoot` takes `PUT` / `DELETE /documents` on any `.md` path under it, at any depth, with generic frontmatter checks; one without is read-only, and `POST /notes` refuses every note. Computed `area` and `repos` follow the configured roots.

- [#471](https://github.com/radoslavirha/homelab-apps/pull/471) [`f450107`](https://github.com/radoslavirha/homelab-apps/commit/f4501070091bb0fb37a7117509119b5731a57213) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Per knowledge base `okf: true` (default `false`): the content root is an OKF v0.3 bundle, so `index.md` and `log.md` at any level and anything under a dot name are not indexed; files without `type` still are.

- [#469](https://github.com/radoslavirha/homelab-apps/pull/469) [`676a2c0`](https://github.com/radoslavirha/homelab-apps/commit/676a2c0b5abfe5f94c9367690780fc2fc293bfde) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Each index run reads the knowledge base's rules from its repository at the indexed commit — `.ok/config.yml` (`contentRules.frontmatter`) and the JSON Schema files it names — once per commit; `GET /status` shows them per knowledge base (`rules`: commit, mappings with their globs and whether each schema loaded, errors). A missing config means no rules; a broken one is reported and logged, and the run goes on. Documents are not validated yet.

- [#470](https://github.com/radoslavirha/homelab-apps/pull/470) [`52a86b1`](https://github.com/radoslavirha/homelab-apps/commit/52a86b1ad562b5ec4bc3011e41af8427f8283355) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Frontmatter is validated by the knowledge base's own JSON Schemas (`.ok/config.yml`, as OpenKnowledge applies them): `PUT /documents` refuses a finding with `400` and one `RULES_FINDING` entry each, an index run logs and counts findings (`knowledge_base.rules.findings`) and still indexes the document. Schemas are compiled with ajv in strict mode; a glob that does not compile and a schema ajv refuses are reported in `GET /status`.

## 0.8.0

### Minor Changes

- [#461](https://github.com/radoslavirha/homelab-apps/pull/461) [`7280b6e`](https://github.com/radoslavirha/homelab-apps/commit/7280b6eaa983e16263ebe31a6fd29674379878ca) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Authorization per knowledge base: `knowledgeBases[].roles` maps `READER` / `EDITOR` / `ADMIN` to IdP roles, and each route checks its level in every knowledge base it touches instead of the API-wide role floors. **Breaking config change:** `readers` is removed and every level must be mapped; the API no longer names any role itself. A caller holding no level in a named knowledge base now gets `404` (was `403`).

- [#458](https://github.com/radoslavirha/homelab-apps/pull/458) [`01f0d5b`](https://github.com/radoslavirha/homelab-apps/commit/01f0d5b7a7aa7eea276f6326ea58e1b1600001f6) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `knowledgeBases[].git.exclude`: path prefixes never indexed, even under `include` (default `[]`), so a repository indexed from its root (`include: ['']`) can skip tool folders such as `.github/` or `.claude/`. New `GET /documents/list`: every document of the readable knowledge bases without content, by metadata `filter` and path `prefix`, ordered by knowledge base and path, cursor-paginated — plain SQL, no embedding.

### Patch Changes

- [#461](https://github.com/radoslavirha/homelab-apps/pull/461) [`7280b6e`](https://github.com/radoslavirha/homelab-apps/commit/7280b6eaa983e16263ebe31a6fd29674379878ca) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Internal: helpers moved from exported functions into classes, and callers moved to the class-based `@radoslavirha/auth` / `@radoslavirha/tsed-auth` API. No behaviour change.

- [#460](https://github.com/radoslavirha/homelab-apps/pull/460) [`bbc2b11`](https://github.com/radoslavirha/homelab-apps/commit/bbc2b11a79f42c9f5cfbbe16797b2a53c93331ef) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update `@radoslavirha/tsed-logger` to 0.8.0, `config-typescript` to 1.2.0, `config-vitest` to 0.5.0, `tsed-common` to 0.7.4, `tsed-platform` to 6.0.7, `tsed-configuration` to 0.11.2, `tsed-swagger` to 9.1.22 and `tsed-mongoose` to 5.1.5. Ts.ED packages now build with decorator metadata (`design:paramtypes`), and specs compile with Vite's Oxc transform instead of SWC. knowledge-base-api's `LoggerProvider` passes its `metaProvider` inside the single `Logger` options object.

- [#461](https://github.com/radoslavirha/homelab-apps/pull/461) [`7280b6e`](https://github.com/radoslavirha/homelab-apps/commit/7280b6eaa983e16263ebe31a6fd29674379878ca) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update toolkit-hub: `tsed-configuration` 0.11.3, `tsed-logger` 0.8.1, `tsed-platform` 6.0.8, `tsed-swagger` 9.1.23.
- Updated dependencies [[`7280b6e`](https://github.com/radoslavirha/homelab-apps/commit/7280b6eaa983e16263ebe31a6fd29674379878ca), [`7280b6e`](https://github.com/radoslavirha/homelab-apps/commit/7280b6eaa983e16263ebe31a6fd29674379878ca), [`bbc2b11`](https://github.com/radoslavirha/homelab-apps/commit/bbc2b11a79f42c9f5cfbbe16797b2a53c93331ef), [`7280b6e`](https://github.com/radoslavirha/homelab-apps/commit/7280b6eaa983e16263ebe31a6fd29674379878ca), [`bbc2b11`](https://github.com/radoslavirha/homelab-apps/commit/bbc2b11a79f42c9f5cfbbe16797b2a53c93331ef)]:
  - @radoslavirha/auth@0.5.0
  - @radoslavirha/tsed-auth@0.5.0
  - @radoslavirha/tsed-health@0.3.8
  - @radoslavirha/tsed-http-provider@0.2.16

## 0.7.3

### Patch Changes

- [#452](https://github.com/radoslavirha/homelab-apps/pull/452) [`2c01cef`](https://github.com/radoslavirha/homelab-apps/commit/2c01cef22a41cb1d4ef47374510d15ec2e2a9fa2) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update `@radoslavirha/tsed-configuration` to 0.11.1, `@radoslavirha/tsed-platform` to 6.0.6 and `@radoslavirha/tsed-swagger` to 9.1.21. In `CONFIGURATION.md`, every nested object, union and union variant is now its own closed `<details>` block, indented under its parent, and a union is printed in full wherever it occurs instead of pointing back to an earlier copy.
- Updated dependencies [[`2c01cef`](https://github.com/radoslavirha/homelab-apps/commit/2c01cef22a41cb1d4ef47374510d15ec2e2a9fa2)]:
  - @radoslavirha/tsed-auth@0.4.3

## 0.7.2

### Patch Changes

- [`d4e8f21`](https://github.com/radoslavirha/homelab-apps/commit/d4e8f210912ac3b2fcbe40ed8b3cbbf0db0d6b2b) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update `@radoslavirha/tsed-configuration` to 0.11.0, `@radoslavirha/tsed-platform` to 6.0.5 and `@radoslavirha/tsed-swagger` to 9.1.20. `CONFIGURATION.md` now collapses alternative configurations and per-entry blocks (e.g. each `externalApis` entry) into `<details>` sections.
- Updated dependencies [[`d4e8f21`](https://github.com/radoslavirha/homelab-apps/commit/d4e8f210912ac3b2fcbe40ed8b3cbbf0db0d6b2b)]:
  - @radoslavirha/tsed-auth@0.4.2

## 0.7.1

### Patch Changes

- [#446](https://github.com/radoslavirha/homelab-apps/pull/446) [`3b5d95e`](https://github.com/radoslavirha/homelab-apps/commit/3b5d95e48cb28f2073110a76052932fd42febe84) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Ship `CONFIGURATION.md`, a configuration reference generated from the config schema and pinned by a test, and update dependencies: the latest toolkit-hub packages (`@radoslavirha/tsed-configuration` 0.10.0, `@radoslavirha/utils` 0.11.0, `@radoslavirha/tsed-logger` 0.7.11 and patch releases), Ts.ED 8.46, mongoose 9.12 and other patch/minor releases.

- [#449](https://github.com/radoslavirha/homelab-apps/pull/449) [`3539f97`](https://github.com/radoslavirha/homelab-apps/commit/3539f9729aa84585a240da181eb847619123d9c1) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Upgrade OpenTelemetry JS to 3.x (SDK 3.1, experimental 0.301): `@opentelemetry/sdk-trace` replaces `sdk-trace-node`, and resources now also carry `os.*` and `service.instance.id`.

- [#449](https://github.com/radoslavirha/homelab-apps/pull/449) [`3539f97`](https://github.com/radoslavirha/homelab-apps/commit/3539f9729aa84585a240da181eb847619123d9c1) Thanks [@radoslavirha](https://github.com/radoslavirha)! - New `otel.resourceAttributes` config key: extra resource attributes (string, number or boolean) on every span, metric and log record. `service.name` and `service.version` stay app-owned and are rejected.
- Updated dependencies [[`3b5d95e`](https://github.com/radoslavirha/homelab-apps/commit/3b5d95e48cb28f2073110a76052932fd42febe84), [`3539f97`](https://github.com/radoslavirha/homelab-apps/commit/3539f9729aa84585a240da181eb847619123d9c1), [`3539f97`](https://github.com/radoslavirha/homelab-apps/commit/3539f9729aa84585a240da181eb847619123d9c1)]:
  - @radoslavirha/auth@0.4.1
  - @radoslavirha/tsed-http-provider@0.2.15
  - @radoslavirha/otel@0.7.0
  - @radoslavirha/tsed-auth@0.4.1
  - @radoslavirha/tsed-health@0.3.7

## 0.7.0

### Minor Changes

- [#438](https://github.com/radoslavirha/homelab-apps/pull/438) [`66024be`](https://github.com/radoslavirha/homelab-apps/commit/66024be9a7a567be3fe46ff5565cd85df20cbadb) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The git source can authenticate with a GitHub token (a fine-grained personal access token) as well as a GitHub App: `github` and `git.github` take `type: token` with the token from a file or a value. A knowledge base on a token must set `git.repository`. Existing App configs parse unchanged.

## 0.6.0

### Minor Changes

- [#437](https://github.com/radoslavirha/homelab-apps/pull/437) [`388a4bc`](https://github.com/radoslavirha/homelab-apps/commit/388a4bc79663ed2212ed41d8b0aef4bf5fb8a519) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Accept every auth verifier type `@radoslavirha/auth` offers.

- [#433](https://github.com/radoslavirha/homelab-apps/pull/433) [`d963d9c`](https://github.com/radoslavirha/homelab-apps/commit/d963d9c9f054bea2673ff29127576b65077ca31f) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `GET /conventions?kb=` serves a knowledge base's house rules: the file its new optional `knowledgeBases[].conventionsPath` names (e.g. `README.md`), read live from the source, so it need not be indexed. Unset answers `200` with nulls.

### Patch Changes

- Updated dependencies [[`0c4b327`](https://github.com/radoslavirha/homelab-apps/commit/0c4b3276fcf804b8f90ec09616c66d326dc10410)]:
  - @radoslavirha/auth@0.4.0
  - @radoslavirha/tsed-auth@0.4.0

## 0.5.0

### Minor Changes

- [#424](https://github.com/radoslavirha/homelab-apps/pull/424) [`671bf0c`](https://github.com/radoslavirha/homelab-apps/commit/671bf0c1ae683bc54e2b0e4167856fd8712ed670) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A git knowledge base can name its repository in the optional `git.repository`, so one GitHub App can serve several knowledge bases. Unset, the App must still cover exactly one repository.

## 0.4.0

### Minor Changes

- [#418](https://github.com/radoslavirha/homelab-apps/pull/418) [`9b284cd`](https://github.com/radoslavirha/homelab-apps/commit/9b284cda876b89ff4485fa4cd5901be851e61dfe) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A git knowledge base can have a GitHub App of its own (`git.github`), so a second repository can be indexed and written. The root `github` stays the default.

### Patch Changes

- Updated dependencies [[`7b3d6bb`](https://github.com/radoslavirha/homelab-apps/commit/7b3d6bb2d9895c4dd7136b6391fb51f588b39247)]:
  - @radoslavirha/tsed-http-provider@0.2.14

## 0.3.2

### Patch Changes

- [#402](https://github.com/radoslavirha/homelab-apps/pull/402) [`e108147`](https://github.com/radoslavirha/homelab-apps/commit/e108147df23ae2606812a2fdd711280f0aba81b1) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Ollama embed calls opt in to retry, so they are still retried now that http-provider no longer retries a `POST` by default.

- [#400](https://github.com/radoslavirha/homelab-apps/pull/400) [`51cc723`](https://github.com/radoslavirha/homelab-apps/commit/51cc7238144d4bd4d781d57c4acb116e911b9ab3) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A delete refused at a stale version now says to show the current document and delete it only if it should still go, instead of telling the caller to write it.
- Updated dependencies []:
  - @radoslavirha/tsed-http-provider@0.2.13
  - @radoslavirha/tsed-health@0.3.6

## 0.3.1

### Patch Changes

- [#365](https://github.com/radoslavirha/homelab-apps/pull/365) [`2327e2e`](https://github.com/radoslavirha/homelab-apps/commit/2327e2e730dfbbcb51108acc86b213769dc65fd9) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - A document holding a NUL byte (e.g. a UTF-16 markdown file) is skipped and logged with its path instead of failing every knowledge base run; any other storage error still fails the run.

- [#397](https://github.com/radoslavirha/homelab-apps/pull/397) [`98c1be3`](https://github.com/radoslavirha/homelab-apps/commit/98c1be31a88c54694ca2292c8b68b418733b871f) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A write refused by GitHub for a stale version (`409`) is no longer retried, so the `409` with the current document answers at once instead of after 14 s of backoff.
- Updated dependencies []:
  - @radoslavirha/tsed-http-provider@0.2.12
  - @radoslavirha/tsed-health@0.3.5

## 0.3.0

### Minor Changes

- [#385](https://github.com/radoslavirha/homelab-apps/pull/385) [`115f9ae`](https://github.com/radoslavirha/homelab-apps/commit/115f9ae88af48374bea52c3c1b838dfe46475891) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Write routes: `POST /notes` (a `raw/` note rendered from fields), `PUT /documents` (a whole `work/` spec or plan) and `DELETE /documents`, each one commit through GitHub's contents API as the App, for the user named in the `On-Behalf-Of` header. They need the new `knowledge-base-api.editor` role, enforce the knowledge base's area, format and naming rules, refuse anything that looks like a secret, run one at a time, answer a stale `version` with `409` and the document as it is now (the `CURRENT` entry of `errors`), and start an incremental indexing run. A document's `version` is now the file's blob SHA instead of the indexed commit. **After deploying, run `POST /reindex?full=true` once** so every stored version becomes a blob SHA (unchanged documents are not embedded again).

### Patch Changes

- [#386](https://github.com/radoslavirha/homelab-apps/pull/386) [`290de7a`](https://github.com/radoslavirha/homelab-apps/commit/290de7ab8c488a6e84bb16d9b51adfe1928f799e) Thanks [@radoslavirha](https://github.com/radoslavirha)! - OpenAPI examples name the knowledge base `development` instead of `dev`, the id it is deployed under from now on.
- Updated dependencies []:
  - @radoslavirha/tsed-http-provider@0.2.11

## 0.2.3

### Patch Changes

- [#326](https://github.com/radoslavirha/homelab-apps/pull/326) [`7c286b3`](https://github.com/radoslavirha/homelab-apps/commit/7c286b3d174f12200420ea3a4151f7166338a60d) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - A failed file read during indexing now stops the other fetch workers instead of leaving them reading the rest of the tree.
- Updated dependencies []:
  - @radoslavirha/tsed-health@0.3.4

## 0.2.2

### Patch Changes

- [#338](https://github.com/radoslavirha/homelab-apps/pull/338) [`0accb0e`](https://github.com/radoslavirha/homelab-apps/commit/0accb0ec2d569606d179772fa0ae8b0a297cb4ad) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Ship the previous release's changes. That release was tagged, but its run failed before any image was built (`mcp/knowledge-base` had no `deploy.json`), so it was never deployed.

## 0.2.1

### Patch Changes

- [`099d0cd`](https://github.com/radoslavirha/homelab-apps/commit/099d0cd52cbb08f3bc850569b2fd5e6ab9b31f4b) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update packages

- [`cdc8602`](https://github.com/radoslavirha/homelab-apps/commit/cdc8602df9612f207fabfc1821f1890239a34722) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Request log lines name the verified caller (`principalSubject`, `principalKind`, `principalIssuer`) and no longer carry request or response bodies — a `GET /search` line used to hold every result snippet.
- Updated dependencies [[`20c61e5`](https://github.com/radoslavirha/homelab-apps/commit/20c61e558621cba57a2b2ae95d902d44ac35baab), [`099d0cd`](https://github.com/radoslavirha/homelab-apps/commit/099d0cd52cbb08f3bc850569b2fd5e6ab9b31f4b)]:
  - @radoslavirha/auth@0.3.0
  - @radoslavirha/otel@0.6.5
  - @radoslavirha/tsed-auth@0.3.1
  - @radoslavirha/tsed-health@0.3.3
  - @radoslavirha/tsed-http-provider@0.2.10

## 0.2.0

### Minor Changes

- [#320](https://github.com/radoslavirha/homelab-apps/pull/320) [`34f3075`](https://github.com/radoslavirha/homelab-apps/commit/34f3075349d88db083c4a541dd7b130c64831fef) Thanks [@radoslavirha](https://github.com/radoslavirha)! - An indexing run now stops when the pod shuts down (or loses the connection holding its lock) instead of running into the drain deadline; the knowledge base records `INTERRUPTED`. `POST /reindex` answers once it knows what happened: `202` with `state: STARTED` or `QUEUED` (replacing the `queued` flag), or `409` when another pod holds the index lock. `github.timeoutMs` now bounds each attempt rather than the whole call, a model's index left under a corrected `dimensions` is dropped at startup, and a test pins the vector query to its HNSW index.

## 0.1.1

### Patch Changes

- Updated dependencies [[`d5b67cb`](https://github.com/radoslavirha/homelab-apps/commit/d5b67cb7293177913233282fcac87de11563b933), [`d5b67cb`](https://github.com/radoslavirha/homelab-apps/commit/d5b67cb7293177913233282fcac87de11563b933), [`d5b67cb`](https://github.com/radoslavirha/homelab-apps/commit/d5b67cb7293177913233282fcac87de11563b933), [`6bd3255`](https://github.com/radoslavirha/homelab-apps/commit/6bd32558bf2a34f2e3160a799d2618c3961853b5)]:
  - @radoslavirha/auth@0.2.2
  - @radoslavirha/tsed-auth@0.3.0
  - @radoslavirha/tsed-http-provider@0.2.9
