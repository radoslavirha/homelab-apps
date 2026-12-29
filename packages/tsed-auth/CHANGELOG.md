# @radoslavirha/tsed-auth

## 0.7.0

### Minor Changes

- [#683](https://github.com/radoslavirha/homelab-apps/pull/683) [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A 401 has the `WWW-Authenticate` header, and the log says why a caller was refused: `AUTH_REFUSED` with the methods, the reason and its detail, `AUTH_FORBIDDEN` with the subject and the required roles. `AuthenticationService` logs `AUTH_CONFIG` at start itself, through the app's `@radoslavirha/tsed-logger`, which is a peer now. `@Authenticate` takes at least one method, and `auth.verifications` counts a request once, also on a route with several methods.

- [#683](https://github.com/radoslavirha/homelab-apps/pull/683) [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - The helpers for tests have an entry of their own: `TestTokenMinter` and `FakeTokenVerifier` come from `@radoslavirha/auth/testing`, and `@radoslavirha/tsed-auth/testing` has them too, next to `TestAgentAuthenticator`. That entry registers no provider, and the main entries of both packages have nothing that signs a token.

- [#683](https://github.com/radoslavirha/homelab-apps/pull/683) [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a) Thanks [@radoslavirha](https://github.com/radoslavirha)! - A decision that admits a caller by token has `claims`, the verified payload, and `PrincipalKind` has values as well as a type.

### Patch Changes

- Updated dependencies [[`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a), [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a), [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a), [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a), [`2242c5b`](https://github.com/radoslavirha/homelab-apps/commit/2242c5b755c1bbbfd553a5a7dca5492086549a4a)]:
  - @radoslavirha/auth@0.7.0

## 0.6.0

### Minor Changes

- [#678](https://github.com/radoslavirha/homelab-apps/pull/678) [`32d63b4`](https://github.com/radoslavirha/homelab-apps/commit/32d63b4db7835bcbc5cd0be91af1db1fec1e1807) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `AuthConfigSchemaFactory` is no longer re-exported. A config model takes it from `@radoslavirha/auth`, as all apps do already.

### Patch Changes

- [#677](https://github.com/radoslavirha/homelab-apps/pull/677) [`064d4f4`](https://github.com/radoslavirha/homelab-apps/commit/064d4f45b6717d02008a8c7f0fc2d8f15f7b9fad) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `typescript` and `@radoslavirha/config-typescript` are dev dependencies, so the images no longer contain the TypeScript compiler.
- Updated dependencies [[`064d4f4`](https://github.com/radoslavirha/homelab-apps/commit/064d4f45b6717d02008a8c7f0fc2d8f15f7b9fad)]:
  - @radoslavirha/auth@0.6.4

## 0.5.6

### Patch Changes

- [#631](https://github.com/radoslavirha/homelab-apps/pull/631) [`414dc12`](https://github.com/radoslavirha/homelab-apps/commit/414dc12fca63530fad6c46e61b8c634a2ac02be7) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Remove the unused dependency `@swc/helpers`.

- [#672](https://github.com/radoslavirha/homelab-apps/pull/672) [`ce2d1e5`](https://github.com/radoslavirha/homelab-apps/commit/ce2d1e57ce1c1534b6db5902dfc7c60f22310343) Thanks [@radoslavirha](https://github.com/radoslavirha)! - No longer depends on `@radoslavirha/tsed-swagger`: the decorators write the name of the security scheme, `BEARER_JWT`, themselves. The OpenAPI documents stay the same.

## 0.5.5

### Patch Changes

- [#608](https://github.com/radoslavirha/homelab-apps/pull/608) [`55de346`](https://github.com/radoslavirha/homelab-apps/commit/55de346a0f0a61dcb15e61bfa2259afed624c656) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update the toolkit-hub packages. `@radoslavirha/redaction` 0.5.0 censors exactly what a selector names, and `redactPaths` describes the selectors itself instead of naming a library.

- [#589](https://github.com/radoslavirha/homelab-apps/pull/589) [`96e6bec`](https://github.com/radoslavirha/homelab-apps/commit/96e6becfed8dd766c7c35109aca23abc7c8300bf) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update `@radoslavirha/tsed-swagger` to 9.2.4. Swagger UI shows the "Select a definition" dropdown when an API has more than one document: in `miot-bridge-api` you can switch between `api` and `commands`.
- Updated dependencies [[`55de346`](https://github.com/radoslavirha/homelab-apps/commit/55de346a0f0a61dcb15e61bfa2259afed624c656)]:
  - @radoslavirha/auth@0.6.3

## 0.5.4

### Patch Changes

- [#591](https://github.com/radoslavirha/homelab-apps/pull/591) [`6c7619e`](https://github.com/radoslavirha/homelab-apps/commit/6c7619e5694e1f416971a12b3b29ea55cd2f9dfe) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update the toolkit-hub packages, among them `@radoslavirha/tsed-platform` 7.0.0 and `@radoslavirha/tsed-mongoose` 6.0.0, and axios 1.23.0. The new configuration key `errorDetails` (default `false`) puts message and stack into every error answer. Without it an unexpected error answers only `InternalServerError`, in local runs too. An error named `MongooseError` or `MongoError` answers 500 instead of 400, validation errors no longer repeat the rejected value, and an error in a log line gives name, message and stack only. `mongodb.enabled` is now required where MongoDB is configured.
- Updated dependencies [[`6c7619e`](https://github.com/radoslavirha/homelab-apps/commit/6c7619e5694e1f416971a12b3b29ea55cd2f9dfe)]:
  - @radoslavirha/auth@0.6.2

## 0.5.3

### Patch Changes

- [#557](https://github.com/radoslavirha/homelab-apps/pull/557) [`37515c0`](https://github.com/radoslavirha/homelab-apps/commit/37515c0542daba84c3bea92463966ead77b1b76c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies: the latest toolkit-hub packages, Ts.ED 8.53.2, mongoose 9.13.6 (security), OpenTelemetry JS 3.2 / 0.303, axios 1.22.0, jose 6.3.1, mqtt 5.18.1, `@modelcontextprotocol/server` 2.6.0, react-router-dom 7.18.8, vite 8.4.5 and other patch and minor releases. The refreshed lockfile also brings the fixed versions of hono, ws, cross-spawn and glob.
- Updated dependencies [[`37515c0`](https://github.com/radoslavirha/homelab-apps/commit/37515c0542daba84c3bea92463966ead77b1b76c)]:
  - @radoslavirha/auth@0.6.1

## 0.5.2

### Patch Changes

- [#529](https://github.com/radoslavirha/homelab-apps/pull/529) [`cdd1962`](https://github.com/radoslavirha/homelab-apps/commit/cdd1962ec364da4064510ae0d96a58cd3eae0218) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Bump toolkit-hub packages to their latest releases: `@radoslavirha/tsed-logger` 0.8.2 (the logged error response body no longer carries the request query string), `@radoslavirha/tsed-configuration` 0.11.5, `@radoslavirha/tsed-platform` 6.0.11 and `@radoslavirha/tsed-swagger` 9.1.26.
- Updated dependencies [[`2e3439a`](https://github.com/radoslavirha/homelab-apps/commit/2e3439a305e020417a04d2c3fc224bf2b14075fe)]:
  - @radoslavirha/auth@0.6.0

## 0.5.1

### Patch Changes

- [#495](https://github.com/radoslavirha/homelab-apps/pull/495) [`6a9bd08`](https://github.com/radoslavirha/homelab-apps/commit/6a9bd08401427a0cf6301770c3d437b0938c96f3) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Bump toolkit-hub packages to their latest releases: `@radoslavirha/tsed-platform` 6.0.9 (Ts.ED TRACE/DEBUG lines are dropped from the logger bridge), `@radoslavirha/tsed-mongoose` 5.1.6, `@radoslavirha/tsed-configuration` 0.11.4, `@radoslavirha/tsed-swagger` 9.1.24, and `@radoslavirha/config-vitest` 0.6.0 for tests.

## 0.5.0

### Minor Changes

- [#461](https://github.com/radoslavirha/homelab-apps/pull/461) [`7280b6e`](https://github.com/radoslavirha/homelab-apps/commit/7280b6eaa983e16263ebe31a6fd29674379878ca) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Breaking: the exported functions are now classes. `createAuthConfigSchema` -> `AuthConfigSchemaFactory.create`, `describeAuthConfig` -> `AuthConfigDescriber.describe`, `credentialSourceOf` -> `new HeaderCredentialSource`, `createKeySource` -> `new CompositeKeySource`, `recordVerification` -> `AuthTelemetry.recordVerification`, `buildVerifiers` / `statusForReason` -> `Authenticator.buildVerifiers` / `Authenticator.statusForReason`, `mintTestToken` / `testSecretBytes` -> `TestTokenMinter.mint` / `TestTokenMinter.secretBytes`, `successOutcome` / `failureOutcome` / `verifiersFor` -> `FakeTokenVerifier.success` / `.failure` / `.verifiersFor`; in `tsed-auth`, `decodeMethods` / `encodeMethods` / `principalOf` -> `AuthGuard.*` and `authenticateBearerJwt` -> `TestAgentAuthenticator.bearerJwt`.

### Patch Changes

- [#460](https://github.com/radoslavirha/homelab-apps/pull/460) [`bbc2b11`](https://github.com/radoslavirha/homelab-apps/commit/bbc2b11a79f42c9f5cfbbe16797b2a53c93331ef) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update `@radoslavirha/tsed-logger` to 0.8.0, `config-typescript` to 1.2.0, `config-vitest` to 0.5.0, `tsed-common` to 0.7.4, `tsed-platform` to 6.0.7, `tsed-configuration` to 0.11.2, `tsed-swagger` to 9.1.22 and `tsed-mongoose` to 5.1.5. Ts.ED packages now build with decorator metadata (`design:paramtypes`), and specs compile with Vite's Oxc transform instead of SWC. knowledge-base-api's `LoggerProvider` passes its `metaProvider` inside the single `Logger` options object.

- [#461](https://github.com/radoslavirha/homelab-apps/pull/461) [`7280b6e`](https://github.com/radoslavirha/homelab-apps/commit/7280b6eaa983e16263ebe31a6fd29674379878ca) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update toolkit-hub: `tsed-configuration` 0.11.3, `tsed-logger` 0.8.1, `tsed-platform` 6.0.8, `tsed-swagger` 9.1.23.
- Updated dependencies [[`7280b6e`](https://github.com/radoslavirha/homelab-apps/commit/7280b6eaa983e16263ebe31a6fd29674379878ca), [`7280b6e`](https://github.com/radoslavirha/homelab-apps/commit/7280b6eaa983e16263ebe31a6fd29674379878ca)]:
  - @radoslavirha/auth@0.5.0

## 0.4.3

### Patch Changes

- [#452](https://github.com/radoslavirha/homelab-apps/pull/452) [`2c01cef`](https://github.com/radoslavirha/homelab-apps/commit/2c01cef22a41cb1d4ef47374510d15ec2e2a9fa2) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update `@radoslavirha/tsed-configuration` to 0.11.1, `@radoslavirha/tsed-platform` to 6.0.6 and `@radoslavirha/tsed-swagger` to 9.1.21. In `CONFIGURATION.md`, every nested object, union and union variant is now its own closed `<details>` block, indented under its parent, and a union is printed in full wherever it occurs instead of pointing back to an earlier copy.

## 0.4.2

### Patch Changes

- [`d4e8f21`](https://github.com/radoslavirha/homelab-apps/commit/d4e8f210912ac3b2fcbe40ed8b3cbbf0db0d6b2b) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update `@radoslavirha/tsed-configuration` to 0.11.0, `@radoslavirha/tsed-platform` to 6.0.5 and `@radoslavirha/tsed-swagger` to 9.1.20. `CONFIGURATION.md` now collapses alternative configurations and per-entry blocks (e.g. each `externalApis` entry) into `<details>` sections.

## 0.4.1

### Patch Changes

- Updated dependencies [[`3b5d95e`](https://github.com/radoslavirha/homelab-apps/commit/3b5d95e48cb28f2073110a76052932fd42febe84)]:
  - @radoslavirha/auth@0.4.1

## 0.4.0

### Minor Changes

- [#435](https://github.com/radoslavirha/homelab-apps/pull/435) [`0c4b327`](https://github.com/radoslavirha/homelab-apps/commit/0c4b3276fcf804b8f90ec09616c66d326dc10410) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Add the `unauthenticated` verifier type: an explicit, per-entry choice, mostly for testing, that admits every request as a configured principal (all configured roles, optional unverified `subjectHeader` label) and makes the boot summary warn.

### Patch Changes

- Updated dependencies [[`0c4b327`](https://github.com/radoslavirha/homelab-apps/commit/0c4b3276fcf804b8f90ec09616c66d326dc10410)]:
  - @radoslavirha/auth@0.4.0

## 0.3.1

### Patch Changes

- [`099d0cd`](https://github.com/radoslavirha/homelab-apps/commit/099d0cd52cbb08f3bc850569b2fd5e6ab9b31f4b) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update packages
- Updated dependencies [[`20c61e5`](https://github.com/radoslavirha/homelab-apps/commit/20c61e558621cba57a2b2ae95d902d44ac35baab), [`099d0cd`](https://github.com/radoslavirha/homelab-apps/commit/099d0cd52cbb08f3bc850569b2fd5e6ab9b31f4b)]:
  - @radoslavirha/auth@0.3.0

## 0.3.0

### Minor Changes

- [#309](https://github.com/radoslavirha/homelab-apps/pull/309) [`6bd3255`](https://github.com/radoslavirha/homelab-apps/commit/6bd32558bf2a34f2e3160a799d2618c3961853b5) Thanks [@radoslavirha](https://github.com/radoslavirha)! - `PrincipalService` lets any provider read the current request's principal (`current()`, or `require()`, which throws `Unauthorized`), so a controller no longer has to pass it down through every handler.

### Patch Changes

- [#304](https://github.com/radoslavirha/homelab-apps/pull/304) [`d5b67cb`](https://github.com/radoslavirha/homelab-apps/commit/d5b67cb7293177913233282fcac87de11563b933) Thanks [@claude-agent-irha](https://github.com/apps/claude-agent-irha)! - Use CommonUtils.isEmpty instead of raw length checks; no behaviour change.
- Updated dependencies [[`d5b67cb`](https://github.com/radoslavirha/homelab-apps/commit/d5b67cb7293177913233282fcac87de11563b933)]:
  - @radoslavirha/auth@0.2.2

## 0.2.1

### Patch Changes

- [`824756b`](https://github.com/radoslavirha/homelab-apps/commit/824756b4d472000c8654370be46e29dba41be49c) Thanks [@radoslavirha](https://github.com/radoslavirha)! - Update dependencies
- Updated dependencies [[`0a461a0`](https://github.com/radoslavirha/homelab-apps/commit/0a461a071568a6dec7294e4b8d99c1737909c35e), [`fb91de6`](https://github.com/radoslavirha/homelab-apps/commit/fb91de63e3153ea82048e1f3c2e0499163db3455), [`b63acb5`](https://github.com/radoslavirha/homelab-apps/commit/b63acb5585ae94c5b6bcdf09fe9477c9aef5e9e9), [`d62060c`](https://github.com/radoslavirha/homelab-apps/commit/d62060cd2a3f4c4f6da4a02c0625772467560730), [`824756b`](https://github.com/radoslavirha/homelab-apps/commit/824756b4d472000c8654370be46e29dba41be49c)]:
  - @radoslavirha/auth@0.2.1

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

### Patch Changes

- Updated dependencies [[`8eff9a3`](https://github.com/radoslavirha/iot-miniservers/commit/8eff9a3fc7c6aea685ad23d70158346f9c1903d6)]:
  - @radoslavirha/auth@0.2.0
