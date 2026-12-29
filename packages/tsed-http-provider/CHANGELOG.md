# @radoslavirha/tsed-http-provider

## 0.5.0

### Minor Changes

- [#681](https://github.com/radoslavirha/homelab-apps/pull/681) [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456) Thanks [@radoslavirha](https://github.com/radoslavirha)! - An upstream call whose caller hung up is logged as the warning `Upstream HTTP request aborted`, and its error is passed on untranslated. Before, it was logged as a failure and became a 502 that said the external API could not be reached.

- [#681](https://github.com/radoslavirha/homelab-apps/pull/681) [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A list in `params` repeats its key (`id=a&id=b`) and is no longer sent as `id[]=a`, which Ts.ED APIs do not read. `delete` takes a `body` in its options, and `@radoslavirha/tsed-http-provider` exports `AuthStrategy`.

- [#681](https://github.com/radoslavirha/homelab-apps/pull/681) [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `UpstreamFailure` reads the status and the body of the upstream's answer from a caught error, and tells a failed token request from a failed call.

- [#681](https://github.com/radoslavirha/homelab-apps/pull/681) [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The logged address of an upstream call has no query any more. Parameters written into the path are logged under `query` with the others and masked by the same `redactPaths`, so a credential in the path no longer reaches the log.

### Patch Changes

- Updated dependencies [[`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456), [`d0cad86`](https://github.com/radoslavirha/homelab-apps/commit/d0cad86cd195f2297435de3b1c5641cb795d8456)]:
  - @radoslavirha/http-provider@0.8.0
  - @radoslavirha/resilience@0.4.0

## 0.4.1

### Patch Changes

- [#677](https://github.com/radoslavirha/homelab-apps/pull/677) [`064d4f4`](https://github.com/radoslavirha/homelab-apps/commit/064d4f45b6717d02008a8c7f0fc2d8f15f7b9fad) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `typescript` and `@radoslavirha/config-typescript` are dev dependencies, so the images no longer contain the TypeScript compiler.
- Updated dependencies [[`064d4f4`](https://github.com/radoslavirha/homelab-apps/commit/064d4f45b6717d02008a8c7f0fc2d8f15f7b9fad)]:
  - @radoslavirha/http-provider@0.7.1
  - @radoslavirha/resilience@0.3.1

## 0.4.0

### Minor Changes

- [#630](https://github.com/radoslavirha/homelab-apps/pull/630) [`43eedb6`](https://github.com/radoslavirha/homelab-apps/commit/43eedb649358fac536e45e660227bd1b51dc7abb) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `degraded()` of the HTTP provider names the external APIs whose circuit breaker is not closed. It replaces `breakers()`, `authBreakers()` and `breakerCheck`, so `health` no longer depends on `resilience`, and none of the four packages re-exports what `resilience` owns. `/health` answers as before.

### Patch Changes

- [#631](https://github.com/radoslavirha/homelab-apps/pull/631) [`414dc12`](https://github.com/radoslavirha/homelab-apps/commit/414dc12fca63530fad6c46e61b8c634a2ac02be7) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Remove the unused dependency `@swc/helpers`.
- Updated dependencies [[`43eedb6`](https://github.com/radoslavirha/homelab-apps/commit/43eedb649358fac536e45e660227bd1b51dc7abb)]:
  - @radoslavirha/http-provider@0.7.0

## 0.3.1

### Patch Changes

- [#610](https://github.com/radoslavirha/homelab-apps/pull/610) [`7486539`](https://github.com/radoslavirha/homelab-apps/commit/7486539824fb63f8fbe9663d14a7f80777c2ce10) Thanks [@radoslavirha](https://github.com/radoslavirha)! - An error answer no longer holds the message of the error that caused it, such as `connect ECONNREFUSED` with an internal host and port. The cause of a failed upstream call is in its `Upstream HTTP request failed` log line and still on the exception as `origin`. A failed QR code lookup logs its cause as `QR_LOOKUP_FAILED`.

- [#608](https://github.com/radoslavirha/homelab-apps/pull/608) [`55de346`](https://github.com/radoslavirha/homelab-apps/commit/55de346a0f0a61dcb15e61bfa2259afed624c656) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update the toolkit-hub packages. `@radoslavirha/redaction` 0.5.0 censors exactly what a selector names, and `redactPaths` describes the selectors itself instead of naming a library.
- Updated dependencies [[`55de346`](https://github.com/radoslavirha/homelab-apps/commit/55de346a0f0a61dcb15e61bfa2259afed624c656)]:
  - @radoslavirha/http-provider@0.6.1

## 0.3.0

### Minor Changes

- [#599](https://github.com/radoslavirha/homelab-apps/pull/599) [`e323180`](https://github.com/radoslavirha/homelab-apps/commit/e323180e678a80f76e9b7267f12f409b68182edf) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Add `HttpProviderService.authBreakers()`: the circuit breaker states of token-exchange requests.

### Patch Changes

- [#455](https://github.com/radoslavirha/homelab-apps/pull/455) [`7023f47`](https://github.com/radoslavirha/homelab-apps/commit/7023f47fcd065127c341a762d5bbc26757aa5051) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - A failed token exchange is logged once, under the auth scope, instead of a second time as a failure of the provider itself.
- Updated dependencies [[`e323180`](https://github.com/radoslavirha/homelab-apps/commit/e323180e678a80f76e9b7267f12f409b68182edf), [`cc40a49`](https://github.com/radoslavirha/homelab-apps/commit/cc40a496d22b8b2946fe3b9a24698f63d6dce9be), [`8da6f2c`](https://github.com/radoslavirha/homelab-apps/commit/8da6f2c23aa644892cabd813ca78ea3248e7223d)]:
  - @radoslavirha/http-provider@0.6.0
  - @radoslavirha/resilience@0.3.0

## 0.2.19

### Patch Changes

- [#595](https://github.com/radoslavirha/homelab-apps/pull/595) [`81d3e13`](https://github.com/radoslavirha/homelab-apps/commit/81d3e13ad8c8562a559b3c2ade956e47b40ac2a7) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The headers configured for an HTTP provider belong to its own origin: a redirect to another origin is followed without them.

- [#591](https://github.com/radoslavirha/homelab-apps/pull/591) [`6c7619e`](https://github.com/radoslavirha/homelab-apps/commit/6c7619e5694e1f416971a12b3b29ea55cd2f9dfe) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update the toolkit-hub packages, among them `@radoslavirha/tsed-platform` 7.0.0 and `@radoslavirha/tsed-mongoose` 6.0.0, and axios 1.23.0. The new configuration key `errorDetails` (default `false`) puts message and stack into every error answer. Without it an unexpected error answers only `InternalServerError`, in local runs too. An error named `MongooseError` or `MongoError` answers 500 instead of 400, validation errors no longer repeat the rejected value, and an error in a log line gives name, message and stack only. `mongodb.enabled` is now required where MongoDB is configured.
- Updated dependencies [[`81d3e13`](https://github.com/radoslavirha/homelab-apps/commit/81d3e13ad8c8562a559b3c2ade956e47b40ac2a7), [`6c7619e`](https://github.com/radoslavirha/homelab-apps/commit/6c7619e5694e1f416971a12b3b29ea55cd2f9dfe)]:
  - @radoslavirha/http-provider@0.5.2

## 0.2.18

### Patch Changes

- [#557](https://github.com/radoslavirha/homelab-apps/pull/557) [`37515c0`](https://github.com/radoslavirha/homelab-apps/commit/37515c0542daba84c3bea92463966ead77b1b76c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies: the latest toolkit-hub packages, Ts.ED 8.53.2, mongoose 9.13.6 (security), OpenTelemetry JS 3.2 / 0.303, axios 1.22.0, jose 6.3.1, mqtt 5.18.1, `@modelcontextprotocol/server` 2.6.0, react-router-dom 7.18.8, vite 8.4.5 and other patch and minor releases. The refreshed lockfile also brings the fixed versions of hono, ws, cross-spawn and glob.
- Updated dependencies [[`37515c0`](https://github.com/radoslavirha/homelab-apps/commit/37515c0542daba84c3bea92463966ead77b1b76c)]:
  - @radoslavirha/http-provider@0.5.1

## 0.2.17

### Patch Changes

- [#529](https://github.com/radoslavirha/homelab-apps/pull/529) [`cdd1962`](https://github.com/radoslavirha/homelab-apps/commit/cdd1962ec364da4064510ae0d96a58cd3eae0218) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Bump toolkit-hub packages to their latest releases: `@radoslavirha/tsed-logger` 0.8.2 (the logged error response body no longer carries the request query string), `@radoslavirha/tsed-configuration` 0.11.5, `@radoslavirha/tsed-platform` 6.0.11 and `@radoslavirha/tsed-swagger` 9.1.26.
- Updated dependencies [[`2e3439a`](https://github.com/radoslavirha/homelab-apps/commit/2e3439a305e020417a04d2c3fc224bf2b14075fe)]:
  - @radoslavirha/http-provider@0.5.0

## 0.2.16

### Patch Changes

- [#460](https://github.com/radoslavirha/homelab-apps/pull/460) [`bbc2b11`](https://github.com/radoslavirha/homelab-apps/commit/bbc2b11a79f42c9f5cfbbe16797b2a53c93331ef) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `HealthCheckService` and `HttpProviderService` take their configuration through an `@Opts` constructor parameter. Their builds now emit decorator metadata, where a plain config object is `Object` and DI failed with `Given token is undefined`; with `@Opts` either resolves without an override, using the defaults. Overrides that call `super(config)` are unchanged.

## 0.2.15

### Patch Changes

- [#446](https://github.com/radoslavirha/homelab-apps/pull/446) [`3b5d95e`](https://github.com/radoslavirha/homelab-apps/commit/3b5d95e48cb28f2073110a76052932fd42febe84) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Describe every configuration field with `.describe()`, so generated configuration references (`ConfigDocs.render`) explain them.
- Updated dependencies [[`3b5d95e`](https://github.com/radoslavirha/homelab-apps/commit/3b5d95e48cb28f2073110a76052932fd42febe84)]:
  - @radoslavirha/http-provider@0.4.4
  - @radoslavirha/resilience@0.2.7

## 0.2.14

### Patch Changes

- [#412](https://github.com/radoslavirha/homelab-apps/pull/412) [`7b3d6bb`](https://github.com/radoslavirha/homelab-apps/commit/7b3d6bb2d9895c4dd7136b6391fb51f588b39247) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Outbound timeout and open-circuit log lines now carry the request's method, url and duration.
- Updated dependencies [[`7b3d6bb`](https://github.com/radoslavirha/homelab-apps/commit/7b3d6bb2d9895c4dd7136b6391fb51f588b39247)]:
  - @radoslavirha/http-provider@0.4.3

## 0.2.13

### Patch Changes

- Updated dependencies [[`e108147`](https://github.com/radoslavirha/homelab-apps/commit/e108147df23ae2606812a2fdd711280f0aba81b1), [`e108147`](https://github.com/radoslavirha/homelab-apps/commit/e108147df23ae2606812a2fdd711280f0aba81b1)]:
  - @radoslavirha/http-provider@0.4.2
  - @radoslavirha/resilience@0.2.6

## 0.2.12

### Patch Changes

- Updated dependencies [[`4cff1d9`](https://github.com/radoslavirha/homelab-apps/commit/4cff1d92dd56689bd05694bc697dd3c7bef3acaf)]:
  - @radoslavirha/resilience@0.2.5
  - @radoslavirha/http-provider@0.4.1

## 0.2.11

### Patch Changes

- Updated dependencies [[`3fea33a`](https://github.com/radoslavirha/homelab-apps/commit/3fea33a040030485bc4c4c2c0213a362313b0f8d), [`c53337c`](https://github.com/radoslavirha/homelab-apps/commit/c53337cb91f48ba1ee815a9f018ddd3836ab0179), [`5309d50`](https://github.com/radoslavirha/homelab-apps/commit/5309d5042d8b1a904879520a9b5f4f885dc65aa2)]:
  - @radoslavirha/http-provider@0.4.0

## 0.2.10

### Patch Changes

- [`099d0cd`](https://github.com/radoslavirha/homelab-apps/commit/099d0cd52cbb08f3bc850569b2fd5e6ab9b31f4b) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update packages
- Updated dependencies [[`099d0cd`](https://github.com/radoslavirha/homelab-apps/commit/099d0cd52cbb08f3bc850569b2fd5e6ab9b31f4b)]:
  - @radoslavirha/http-provider@0.3.3
  - @radoslavirha/resilience@0.2.4

## 0.2.9

### Patch Changes

- [#304](https://github.com/radoslavirha/homelab-apps/pull/304) [`d5b67cb`](https://github.com/radoslavirha/homelab-apps/commit/d5b67cb7293177913233282fcac87de11563b933) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Use StringUtils.isNotEmpty for URL checks in request logging; no behaviour change.

## 0.2.8

### Patch Changes

- [#279](https://github.com/radoslavirha/homelab-apps/pull/279) [`d67638d`](https://github.com/radoslavirha/homelab-apps/commit/d67638d551c197e7a380e65cca20c2d4e468626c) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Outbound HTTP logging sections (headers, query, request, response) stay disabled unless switched on, so a `logging` block with only `enabled`/`stack` no longer logs payloads unredacted.

- [#280](https://github.com/radoslavirha/homelab-apps/pull/280) [`5ca23a4`](https://github.com/radoslavirha/homelab-apps/commit/5ca23a41bec2e6e382038ff332de3a5ac04e5bf7) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Outbound logging now redacts credentials injected through `auth.transport` headers and query params, and `x-api-key` by default.
- Updated dependencies [[`663d4c8`](https://github.com/radoslavirha/homelab-apps/commit/663d4c8d756157cf23296c89ac1820ce0cb10971), [`b5893aa`](https://github.com/radoslavirha/homelab-apps/commit/b5893aa9e781fbd6d8dc89cb2bcaa12687462c47)]:
  - @radoslavirha/resilience@0.2.3
  - @radoslavirha/http-provider@0.3.2

## 0.2.7

### Patch Changes

- [#162](https://github.com/radoslavirha/homelab-apps/pull/162) [`37c509a`](https://github.com/radoslavirha/homelab-apps/commit/37c509af829b91561f12e8f9977155db8e9f2178) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A failed 401 auth replay is no longer translated twice, so the error keeps its status message and original Axios `origin`.

- [`824756b`](https://github.com/radoslavirha/homelab-apps/commit/824756b4d472000c8654370be46e29dba41be49c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies
- Updated dependencies [[`37c69e7`](https://github.com/radoslavirha/homelab-apps/commit/37c69e7a79b1d4d634d4717902b1835bf143cd10), [`afe7359`](https://github.com/radoslavirha/homelab-apps/commit/afe735959395836e67efb5d259b1ccaf1d2aab14), [`824756b`](https://github.com/radoslavirha/homelab-apps/commit/824756b4d472000c8654370be46e29dba41be49c)]:
  - @radoslavirha/http-provider@0.3.1
  - @radoslavirha/resilience@0.2.2

## 0.2.6

### Patch Changes

- [`d7e18b1`](https://github.com/radoslavirha/iot-miniservers/commit/d7e18b1b64e5af39e73a631f78698958f58f59c0) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Adjust http provider message

## 0.2.5

### Patch Changes

- Updated dependencies [[`f10be00`](https://github.com/radoslavirha/iot-miniservers/commit/f10be00f4102a54e5357b81018fbd0885ac8b70b)]:
  - @radoslavirha/http-provider@0.3.0

## 0.2.4

### Patch Changes

- [`8046bc5`](https://github.com/radoslavirha/iot-miniservers/commit/8046bc5e20911838609caef053f1a5d209c3cd82) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies
- Updated dependencies [[`8046bc5`](https://github.com/radoslavirha/iot-miniservers/commit/8046bc5e20911838609caef053f1a5d209c3cd82)]:
  - @radoslavirha/http-provider@0.2.2
  - @radoslavirha/resilience@0.2.1

## 0.2.3

### Patch Changes

- [`b14ef8c`](https://github.com/radoslavirha/iot-miniservers/commit/b14ef8cedc63a488bc7dbfb62791601135129443) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Enable the `@radoslavirha/utils` reuse lint rules in every workspace that depends on `utils`.
  
  The rules flag a hand-written check that the toolkit already provides a type predicate for —
  `=== null`, `=== undefined`, `typeof x === 'string' | 'boolean' | 'number' | 'function'`,
  `instanceof Date`, `Array.isArray`, `JSON.parse(JSON.stringify(...))` — and a `lodash` import that
  should come from `utils` instead. Each message names the replacement and what it narrows to.
  
  They ship from `@radoslavirha/utils/eslint`, **not** `@radoslavirha/config-eslint`, so that a rule
  and the method it recommends are released together and a project can never be advised to call
  something its installed version lacks. Nothing needed installing — `utils` is already a dependency
  at the required version everywhere the rules are now enabled; this is wiring only:
  
  ```js
  import PreferUtils from '@radoslavirha/utils/eslint';
  
  export default config(...Config, ...PreferUtils);
  ```
  
  Enabled in the seven workspaces that depend on `utils`, and deliberately not in the four that do
  not (`health`, `resilience`, `tsed-resilience`, `ui-*`), where the rules would only produce noise.
  The ruleset already excludes `*.spec.ts`: `expect(Array.isArray(x)).toBe(true)` is asserting a raw
  fact about a value, and routing it through a toolkit guard would partly test the toolkit.
  
  Every finding is fixed rather than suppressed, so the baseline is **zero warnings** and
  `--max-warnings 0` passes today. That is the point of doing it this way: the rules are graded
  `warn` because a raw check is occasionally the clearer choice, but a permanently-warning baseline
  makes the next real finding invisible and forces every reader to re-derive which of the standing
  warnings were deliberate. A clean baseline keeps the signal, and leaves the option of enforcing it.

- [`b14ef8c`](https://github.com/radoslavirha/iot-miniservers/commit/b14ef8cedc63a488bc7dbfb62791601135129443) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Use `@radoslavirha/utils` guards instead of hand-written ones in backend code.
  
  Every package here already depends on `@radoslavirha/utils`, but a number of call sites still
  wrote the check by hand: `!== undefined`, `typeof x === 'string'`, `typeof x === 'function'`,
  `Array.isArray(x)`. The toolkit ships type predicates for all of them, so the hand-written form is
  a second implementation of something the dependency already provides — and the place the
  difference shows is narrowing, which the predicates carry and an ad-hoc check only reproduces by
  accident.
  
  All raw guards in the packages that depend on `utils` are now replaced, so the repo is clean under
  the reuse rules adopted alongside this change. `ui/*` is out of scope — those bundles do not
  depend on `utils` — as are `health`, `resilience` and `tsed-resilience`, which do not either.
  
  Two of the replacements are not the obvious ones, and both would have been behaviour changes:
  
  - **`MiotTransport.callAction` keeps its explicit branches** rather than collapsing into
    `ArrayUtils.toArray`, which looks like a drop-in and is not: `toArray` maps `null` to `[]`, where
    the existing code wraps it as `[null]` and sends it to the device as an action argument.
  - **`resolveUrl` keeps its `=== ''` comparisons.** `CommonUtils.isEmpty` covers both cases in one
    call but returns a plain `boolean`, not a type predicate, so folding the two together would have
    dropped the narrowing that the following `ABSOLUTE_URL.test(url)` depends on.
  
  One site needed restructuring rather than substitution. In `attachRequestLogging`, TypeScript
  narrows `requestConfig` itself through `requestConfig?._logStartedAt === undefined` — a special
  rule for optional-chain comparisons that a user-defined predicate does not get. Hoisting the value
  to a local gives the narrowing something to attach to, and shortens the expression.
- Updated dependencies [[`b14ef8c`](https://github.com/radoslavirha/iot-miniservers/commit/b14ef8cedc63a488bc7dbfb62791601135129443), [`b14ef8c`](https://github.com/radoslavirha/iot-miniservers/commit/b14ef8cedc63a488bc7dbfb62791601135129443)]:
  - @radoslavirha/http-provider@0.2.1

## 0.2.2

### Patch Changes

- [`d1d7337`](https://github.com/radoslavirha/iot-miniservers/commit/d1d73375fdbfe1a4df0407c63a6ba910944e3c4e) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Name outbound log lines `Upstream HTTP request completed` / `Upstream HTTP request failed`.

  Outbound calls used the same `Request completed` / `Request failed` messages as the
  inbound entries from `@radoslavirha/tsed-logger`, so in Grafana the two directions were
  indistinguishable unless the query also filtered on `scope`.

  The message now carries the direction and the transport, which also leaves room for a
  future non-HTTP client (gRPC, MQTT) to get its own message instead of overloading this one.

## 0.2.1

### Patch Changes

- [`a97c558`](https://github.com/radoslavirha/iot-miniservers/commit/a97c558d31f8ae3095b1d1553626f9fd2e625896) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Log the full outbound URL, base included.

  Axios keeps `baseURL` and `url` apart on the config until the adapter runs, so the
  interceptor logged a bare path (`/files/portal/docs/...`) with no host. Lines from
  different providers were indistinguishable and could not be traced back to a target.

  `resolveUrl()` now joins the two the way axios does: one separator regardless of the
  slashes on either side, an already-absolute `url` wins over `baseURL`, and an empty `url`
  falls back to `baseURL` alone.

## 0.2.0

### Minor Changes

- [#54](https://github.com/radoslavirha/iot-miniservers/pull/54) [`830cac2`](https://github.com/radoslavirha/iot-miniservers/commit/830cac2c4aac6a671b4ad9b4c80046e2d07b1d0d) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Route every outbound HTTP call through configured, logged clients.

  **`@radoslavirha/http-provider`**

  `factory.get(key)` now returns an `HttpClient` — this package's own transport-neutral contract —
  instead of an `AxiosInstance`. **This changes the public return type.** Axios is an
  implementation detail: auth, resilience and configuration are already this package's concerns, so
  exposing a third-party client's API as ours tied every consumer to it and made the transport
  impossible to change. A single internal adapter is now the only place that speaks axios.

  Client methods resolve to the **response body**, options are transport-neutral (`headers`,
  `params`, `signal`, `responseType: 'json' | 'text' | 'binary'`), and `raw` remains as an escape
  hatch for integrations and tests.

  The package stays framework-agnostic and gains **no** logging. Instead it exposes an
  `onInstanceCreated(instance, key, role)` hook, called for each new client _before_ auth and
  resilience interceptors attach. Ordering is the point: axios runs response interceptors in
  registration order, so anything registered through the hook observes a raw failure before the
  401 auth handler recovers it. The token-exchange auth call now runs through the provider's
  resilience policy instead of bare axios, and is surfaced through the hook with `role: 'auth'`.

  **`@radoslavirha/tsed-http-provider`** (new package)

  Injectable `HttpProviderService` that builds clients from `externalApis` configuration and adds
  what the framework-agnostic core leaves out:

  - **Logging** — one line per outbound exchange, scoped per API (`HTTP_CLIENT:<key>`), attached
    through the hook. Redaction is delegated to `@radoslavirha/redaction`, sharing the
    `{ enabled, redactPaths }` vocabulary with `tsed-logger`'s inbound `requests` section;
    redactors compile once per API, never per request. Auth headers are redacted by default and
    non-textual responses log as `[[ BINARY ]]`.
  - **Failure translation** — a response interceptor maps transport failures onto Ts.ED
    exceptions: circuit open to `ServiceUnavailable`, timeout or cancellation to `GatewayTimeout`,
    upstream error or unreachable host to `BadGateway`, keeping the original as `origin`. It is
    attached _after_ the auth interceptor, so a 401 still reaches the auth retry untranslated.
    Previously an external outage surfaced as a raw axios stack in a 500.
  - **Client resolution** — an `@InjectHttpClient(key)` property decorator, built on Ts.ED's
    `@Inject(token, transform)`.

  `externalApis` parsing requires listed enum keys and intentionally tolerates unknown extra keys
  at runtime for rolling-deployment compatibility (extra keys are stripped after parsing).

  `Logger` is resolved from the DI container, so subclasses pass only configuration. Endpoint
  services therefore need no base class, no constructor and no try/catch, and never name an HTTP
  library. Deserialization stays a separate concern — endpoints call `Serializer` from
  `@radoslavirha/tsed-common` directly.

  **APIs**

  - `interactive-map-feeder-api`: ČHMÚ base URLs moved from hardcoded strings into `externalApis`
    (`CHMI_PORTAL`, `CHMI_OPENDATA` — two distinct hosts). Transport wrappers now live under
    `src/v1/endpoints/chmi` as `ChmiPortalEndpoint` and `ChmiRadarEndpoint`, and
    `RadarService`/`RadarImageService` depend on those endpoint wrappers instead of transport-owning
    services.
  - `miot-bridge-api`: `MiotSpecV2Endpoint` reads its base URL from `externalApis.MIOT_SPEC`;
    `specUrl()` still returns an absolute URL, now composed from the client's configured `baseURL`.
    The pre-existing `http` config section keeps its original meaning (notification settings) and
    is untouched.

  Deployment note: `interactive-map-feeder-api` and `miot-bridge-api` need the new `externalApis`
  block added to their ConfigMaps before rollout. Logging defaults are metadata-only (`enabled: true`
  with payload sections disabled unless explicitly enabled).

### Patch Changes

- Updated dependencies [[`830cac2`](https://github.com/radoslavirha/iot-miniservers/commit/830cac2c4aac6a671b4ad9b4c80046e2d07b1d0d), [`ccb17cc`](https://github.com/radoslavirha/iot-miniservers/commit/ccb17cc3238db60ecd521ce7606bd2687c580603)]:
  - @radoslavirha/http-provider@0.2.0
  - @radoslavirha/resilience@0.2.0
