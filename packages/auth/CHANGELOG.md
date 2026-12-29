# @radoslavirha/auth

## 0.7.0

### Minor Changes

- [#683](https://github.com/radoslavirha/homelab-apps/pull/683) [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A 401 has the `WWW-Authenticate` header, and the log says why a caller was refused: `AUTH_REFUSED` with the methods, the reason and its detail, `AUTH_FORBIDDEN` with the subject and the required roles. `AuthenticationService` logs `AUTH_CONFIG` at start itself, through the app's `@radoslavirha/tsed-logger`, which is a peer now. `@Authenticate` takes at least one method, and `auth.verifications` counts a request once, also on a route with several methods.

- [#683](https://github.com/radoslavirha/homelab-apps/pull/683) [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The app stops at boot, naming the key, when a value under `auth` could never verify a token: an unknown algorithm or an empty list of them, `HS*` for a JWKS, a public key that does not fit its algorithm, a JWKS address that is not `http` or `https`, a `timeoutMs` above 2147483647, an empty `rolesClaim`.

- [#683](https://github.com/radoslavirha/homelab-apps/pull/683) [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `MeterInstruments` creates the instruments of a meter once per meter provider, so that metrics are recorded also when the first use comes before the SDK starts. `@opentelemetry/api` is only a peer of `@radoslavirha/otel` and `@radoslavirha/auth`: the app installs it.

- [#683](https://github.com/radoslavirha/homelab-apps/pull/683) [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The helpers for tests have an entry of their own: `TestTokenMinter` and `FakeTokenVerifier` come from `@radoslavirha/auth/testing`, and `@radoslavirha/tsed-auth/testing` has them too, next to `TestAgentAuthenticator`. That entry registers no provider, and the main entries of both packages have nothing that signs a token.

- [#683](https://github.com/radoslavirha/homelab-apps/pull/683) [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A decision that admits a caller by token has `claims`, the verified payload, and `PrincipalKind` has values as well as a type.

## 0.6.4

### Patch Changes

- [#677](https://github.com/radoslavirha/homelab-apps/pull/677) [`064d4f4`](https://github.com/radoslavirha/homelab-apps/commit/064d4f45b6717d02008a8c7f0fc2d8f15f7b9fad) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `typescript` and `@radoslavirha/config-typescript` are dev dependencies, so the images no longer contain the TypeScript compiler.

## 0.6.3

### Patch Changes

- [#608](https://github.com/radoslavirha/homelab-apps/pull/608) [`55de346`](https://github.com/radoslavirha/homelab-apps/commit/55de346a0f0a61dcb15e61bfa2259afed624c656) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update the toolkit-hub packages. `@radoslavirha/redaction` 0.5.0 censors exactly what a selector names, and `redactPaths` describes the selectors itself instead of naming a library.

## 0.6.2

### Patch Changes

- [#591](https://github.com/radoslavirha/homelab-apps/pull/591) [`6c7619e`](https://github.com/radoslavirha/homelab-apps/commit/6c7619e5694e1f416971a12b3b29ea55cd2f9dfe) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update the toolkit-hub packages, among them `@radoslavirha/tsed-platform` 7.0.0 and `@radoslavirha/tsed-mongoose` 6.0.0, and axios 1.23.0. The new configuration key `errorDetails` (default `false`) puts message and stack into every error answer. Without it an unexpected error answers only `InternalServerError`, in local runs too. An error named `MongooseError` or `MongoError` answers 500 instead of 400, validation errors no longer repeat the rejected value, and an error in a log line gives name, message and stack only. `mongodb.enabled` is now required where MongoDB is configured.

## 0.6.1

### Patch Changes

- [#557](https://github.com/radoslavirha/homelab-apps/pull/557) [`37515c0`](https://github.com/radoslavirha/homelab-apps/commit/37515c0542daba84c3bea92463966ead77b1b76c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies: the latest toolkit-hub packages, Ts.ED 8.53.2, mongoose 9.13.6 (security), OpenTelemetry JS 3.2 / 0.303, axios 1.22.0, jose 6.3.1, mqtt 5.18.1, `@modelcontextprotocol/server` 2.6.0, react-router-dom 7.18.8, vite 8.4.5 and other patch and minor releases. The refreshed lockfile also brings the fixed versions of hono, ws, cross-spawn and glob.

## 0.6.0

### Minor Changes

- [#524](https://github.com/radoslavirha/homelab-apps/pull/524) [`2e3439a`](https://github.com/radoslavirha/homelab-apps/commit/2e3439a305e020417a04d2c3fc224bf2b14075fe) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Add the `local-api-key` verifier type, a workaround for deployments with no IdP: `Authorization: Bearer <key>` matched against configured users, each with a key from a file or a value and its own roles.

## 0.5.0

### Minor Changes

- [#461](https://github.com/radoslavirha/homelab-apps/pull/461) [`7280b6e`](https://github.com/radoslavirha/homelab-apps/commit/7280b6eaa983e16263ebe31a6fd29674379878ca) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Breaking: the exported functions are now classes. `createAuthConfigSchema` -> `AuthConfigSchemaFactory.create`, `describeAuthConfig` -> `AuthConfigDescriber.describe`, `credentialSourceOf` -> `new HeaderCredentialSource`, `createKeySource` -> `new CompositeKeySource`, `recordVerification` -> `AuthTelemetry.recordVerification`, `buildVerifiers` / `statusForReason` -> `Authenticator.buildVerifiers` / `Authenticator.statusForReason`, `mintTestToken` / `testSecretBytes` -> `TestTokenMinter.mint` / `TestTokenMinter.secretBytes`, `successOutcome` / `failureOutcome` / `verifiersFor` -> `FakeTokenVerifier.success` / `.failure` / `.verifiersFor`; in `tsed-auth`, `decodeMethods` / `encodeMethods` / `principalOf` -> `AuthGuard.*` and `authenticateBearerJwt` -> `TestAgentAuthenticator.bearerJwt`.

- [#461](https://github.com/radoslavirha/homelab-apps/pull/461) [`7280b6e`](https://github.com/radoslavirha/homelab-apps/commit/7280b6eaa983e16263ebe31a6fd29674379878ca) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Add `RoleMapping`, authorization by level — an app's levels mapped to IdP roles (one string or a list) in configuration, so no IdP role name is written in code.

## 0.4.1

### Patch Changes

- [#446](https://github.com/radoslavirha/homelab-apps/pull/446) [`3b5d95e`](https://github.com/radoslavirha/homelab-apps/commit/3b5d95e48cb28f2073110a76052932fd42febe84) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Describe every configuration field with `.describe()`, so generated configuration references (`ConfigDocs.render`) explain them.

## 0.4.0

### Minor Changes

- [#435](https://github.com/radoslavirha/homelab-apps/pull/435) [`0c4b327`](https://github.com/radoslavirha/homelab-apps/commit/0c4b3276fcf804b8f90ec09616c66d326dc10410) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Add the `unauthenticated` verifier type: an explicit, per-entry choice, mostly for testing, that admits every request as a configured principal (all configured roles, optional unverified `subjectHeader` label) and makes the boot summary warn.

## 0.3.0

### Minor Changes

- [#330](https://github.com/radoslavirha/homelab-apps/pull/330) [`20c61e5`](https://github.com/radoslavirha/homelab-apps/commit/20c61e558621cba57a2b2ae95d902d44ac35baab) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Verify a token with no `kid` against a JWKS holding several matching keys (as during key rotation) by trying each candidate key, instead of refusing it as `invalid`. Adds `AmbiguousKeyError`, an `UnresolvableKeyError` that carries the candidate keys.

### Patch Changes

- [`099d0cd`](https://github.com/radoslavirha/homelab-apps/commit/099d0cd52cbb08f3bc850569b2fd5e6ab9b31f4b) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update packages

## 0.2.2

### Patch Changes

- [#304](https://github.com/radoslavirha/homelab-apps/pull/304) [`d5b67cb`](https://github.com/radoslavirha/homelab-apps/commit/d5b67cb7293177913233282fcac87de11563b933) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - One class per file for the key-source errors and AuthConfigurationError, and toolkit empty checks; exports unchanged.

## 0.2.1

### Patch Changes

- [#185](https://github.com/radoslavirha/homelab-apps/pull/185) [`0a461a0`](https://github.com/radoslavirha/homelab-apps/commit/0a461a071568a6dec7294e4b8d99c1737909c35e) Thanks [@radoslavirha](https://github.com/radoslavirha)! - JwtVerifier now rejects bearer tokens that carry no `exp` claim instead of accepting them as never-expiring.

- [#189](https://github.com/radoslavirha/homelab-apps/pull/189) [`fb91de6`](https://github.com/radoslavirha/homelab-apps/commit/fb91de63e3153ea82048e1f3c2e0499163db3455) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Reject a bearer-jwt entry that lists the same trusted issuer twice at boot, instead of silently letting the later row replace the earlier one.

- [#186](https://github.com/radoslavirha/homelab-apps/pull/186) [`b63acb5`](https://github.com/radoslavirha/homelab-apps/commit/b63acb5585ae94c5b6bcdf09fe9477c9aef5e9e9) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A malformed inline PEM key is now rejected as an invalid credential instead of being reported as an indeterminate (503) key-source outage.

- [#217](https://github.com/radoslavirha/homelab-apps/pull/217) [`d62060c`](https://github.com/radoslavirha/homelab-apps/commit/d62060cd2a3f4c4f6da4a02c0625772467560730) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - A token whose algorithm is not allowed for its issuer (HS256, `none`) is now reported as invalid (401) instead of indeterminate (503) on JWKS-backed issuers.

- [`824756b`](https://github.com/radoslavirha/homelab-apps/commit/824756b4d472000c8654370be46e29dba41be49c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies

## 0.2.0

### Minor Changes

- [#100](https://github.com/radoslavirha/iot-miniservers/pull/100) [`8eff9a3`](https://github.com/radoslavirha/iot-miniservers/commit/8eff9a3fc7c6aea685ad23d70158346f9c1903d6) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Inbound authentication, split into a framework-free half and a Ts.ED half.
  
  `@radoslavirha/auth` decides: `Principal`, the verification-outcome vocabulary, a JWT verifier over
  static or JWKS keys, and the Zod config schema. It reads no request and imports no framework — a
  transport extracts the credential and applies the decision, which is what lets the same verifier serve
  HTTP today and MQTT or a queue later.
  
  `@radoslavirha/tsed-auth` wires that into a request: the guard, `@Authenticate` / `@Anonymous` /
  `@RequireRoles` / `@CurrentPrincipal`, OpenAPI security metadata, and a SuperTest helper for
  integration suites.
  
  `@RequireRoles('qr-manager.admin')` is the authorization half. A missing role is `403` rather than
  `401` — the credential is good, so re-authenticating cannot help — and the comparison is an exact
  string match with no hierarchy. It lives in the same endpoint store entry as the auth method rather
  than in a second middleware, so one guard runs both checks in the right order.
  
  It works on a class, a method, or both, and stacking is **"or" within one decorator, "and" between
  them** — a method can only ever narrow what its class allowed. That reading is enforced by the shape,
  not by convention: Ts.ED concatenates arrays when merging endpoint options, so a flat list would have
  turned a class `reader` plus a method `admin` into one "any of" set and let a reader through the
  admin-only route. Each decorator's roles are stored in their own inner array so the same concatenation
  produces the safe meaning instead.
  
  In the OpenAPI document it emits a `403` whose description names the roles. Putting them in the
  security requirement instead — `{ BEARER_JWT: ['qr-manager.admin'] }` — would render in Swagger UI and
  be invalid: the spec requires that array to be empty for a scheme of `type: http`.
  
  **A route can admit several methods**, and each verifier finds its own credential:
  
  ```ts
  @Authenticate(AuthMethod.Idp, AuthMethod.ApiKey)   // either
  ```
  
  They are tried in the order listed and the first that verifies wins. A verifier that finds no
  credential of its own steps aside rather than refusing, so "no API key present" cannot reject a caller
  who sent a perfectly good bearer token. `ITokenVerifier.extract(source)` is what makes that possible —
  a mechanism owns where its credential travels, so adding an API-key verifier needs no change to any
  transport. The transport supplies a `CredentialSource`, which knows only how to answer "what is header
  X".
  
  **When every method fails, the reason is folded by severity, not taken from the last one tried.** An
  `indeterminate` outcome wins outright and answers `503`; then any reason other than `missing`; then
  `missing`. Without that ordering a JWKS outage followed by "no key present" would answer `401`,
  telling a caller with a valid token to fix it while the real fault is an outage they cannot see. Every
  named method is also resolved before any runs, so a typo in the second cannot hide behind the first
  succeeding.
  
  Three decisions worth knowing before using it:
  
  - **`@Authenticate(...)` takes at least one method**, and they name *callers*, not a mechanism. How a
    credential is checked is the `type` inside that entry's configuration. So an API can admit its
    people on one route and a device fleet on another even though both arrive as bearer JWTs. A
    method-level decorator **replaces** the class-level one rather than adding to it, so widening a
    route is always written on the route, in full — never an emergent property of two decorators
    meeting.
  - **The names belong to the service.** It declares its own enum and feeds it to
    `createAuthConfigSchema`, so a deployment that never configured a method fails to parse at boot
    naming the missing key, rather than answering 500 on the first guarded request.
  - **There is no way to switch it off.** No mode, no `enabled` flag, no permissive verifier type —
    every such state is one where a forgotten key in a values file leaves a service up, healthy and
    unauthenticated.
  
  Import `createAuthConfigSchema` from `@radoslavirha/auth`, not from the Ts.ED wrapper that re-exports
  it: the wrapper's barrel also carries `AuthenticationService`, whose `@Injectable()` runs on import, so
  a pure schema import would register a DI provider that every unit test then has to satisfy.
