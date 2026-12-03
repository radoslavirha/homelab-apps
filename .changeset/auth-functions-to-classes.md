---
"@radoslavirha/auth": minor
"@radoslavirha/tsed-auth": minor
---

Breaking: the exported functions are now classes. `createAuthConfigSchema` -> `AuthConfigSchemaFactory.create`, `describeAuthConfig` -> `AuthConfigDescriber.describe`, `credentialSourceOf` -> `new HeaderCredentialSource`, `createKeySource` -> `new CompositeKeySource`, `recordVerification` -> `AuthTelemetry.recordVerification`, `buildVerifiers` / `statusForReason` -> `Authenticator.buildVerifiers` / `Authenticator.statusForReason`, `mintTestToken` / `testSecretBytes` -> `TestTokenMinter.mint` / `TestTokenMinter.secretBytes`, `successOutcome` / `failureOutcome` / `verifiersFor` -> `FakeTokenVerifier.success` / `.failure` / `.verifiersFor`; in `tsed-auth`, `decodeMethods` / `encodeMethods` / `principalOf` -> `AuthGuard.*` and `authenticateBearerJwt` -> `TestAgentAuthenticator.bearerJwt`.
