/**
 * Ts.ED wiring for `@radoslavirha/auth`.
 *
 * The core package decides; this one reads a header, throws the right
 * exception, and makes the result injectable. Keeping the split means every
 * outcome is testable without a server.
 */

export { AuthGuard, PRINCIPAL_CONTEXT_KEY } from './AuthGuard.js';
export { AuthenticationService } from './AuthenticationService.js';
export { PrincipalPipe } from './PrincipalPipe.js';
export { PrincipalService } from './PrincipalService.js';
export { Anonymous, Authenticate, CurrentPrincipal, RequireRoles } from './decorators.js';
export { TestAgentAuthenticator } from './testing/TestAgentAuthenticator.js';
export type { AuthenticatableAgent } from './testing/TestAgentAuthenticator.js';

export type { AuthGuardOptions } from './AuthGuard.js';
export type { CredentialSource } from '@radoslavirha/auth';
export { HeaderCredentialSource } from '@radoslavirha/auth';

// Re-exported for the code of a service that runs with the guard anyway. `AuthConfigSchemaFactory` is
// left out on purpose: a config model takes it from `@radoslavirha/auth`, because an import of this
// package registers `AuthenticationService`, which every unit test that reads the config would then
// have to satisfy.
export {
    AuthConfigDescriber,
    AuthConfigSchema,
    AuthConfigurationError,
    VerificationReason,
    VerifierType
} from '@radoslavirha/auth';
// The test kit too: a service writing 401 integration tests needs to mint a
// token, and should not have to depend on the core package to do it.
export { FakeTokenVerifier, TEST_METHOD, TEST_SECRET, TestTokenMinter } from '@radoslavirha/auth';
export type {
    AuthConfig,
    AuthConfigInput,
    AuthConfigSummary,
    Principal,
    PrincipalKind,
    TrustedIssuer,
    UnauthenticatedSummary,
    UnauthenticatedVerifierConfig
} from '@radoslavirha/auth';
