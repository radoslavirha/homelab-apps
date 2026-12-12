/**
 * Public surface of `@radoslavirha/auth`.
 *
 * **Written complete by P1.0 and touched by nobody else.** A barrel only
 * re-exports, so several units appending their own line to it in parallel is
 * several conflicts on one file. The exports for units that have not been built
 * yet are listed below in the order they will land, so a later unit adds its
 * line rather than deciding where to put it.
 */

// ─── Contracts ────────────────────────────────────────────────────────────────

export { HeaderCredentialSource } from './HeaderCredentialSource.js';
export type { CredentialSource } from './CredentialSource.js';
export type { RefusedOutcome, VerifiedOutcome } from './VerificationOutcome.js';
export { VerifierType } from './VerifierType.js';
export { VerificationReason } from './VerificationOutcome.js';

export type { Principal, PrincipalKind } from './Principal.js';
export type { VerificationOutcome } from './VerificationOutcome.js';
export type { Credential, ITokenVerifier } from './ITokenVerifier.js';
export { AmbiguousKeyError } from './AmbiguousKeyError.js';
export { UnresolvableKeyError } from './IKeySource.js';
export type { IKeySource, KeyLookup, VerificationKey } from './IKeySource.js';

// ─── Pipeline ─────────────────────────────────────────────────────────────────

export { AuthConfigurationError } from './AuthConfigurationError.js';
export { Authenticator } from './Authenticator.js';
export { AuthConfigDescriber } from './AuthConfigDescriber.js';

export type { AuthDecision, AuthVerifiers } from './Authenticator.js';
export type { AuthConfigSummary, IssuerSummary, UnauthenticatedSummary } from './AuthConfigDescriber.js';

// ─── Observability ────────────────────────────────────────────────────────────

export {
    ATTR_AUTH_ISSUER,
    ATTR_AUTH_OUTCOME,
    AUTH_METER_NAME,
    AuthTelemetry,
    METRIC_AUTH_VERIFICATIONS
} from './AuthTelemetry.js';

// ─── Configuration ────────────────────────────────────────────────────────────

export {
    AuthConfigSchema,
    JwksKeySchema,
    JwtVerifierSchema,
    KeySchema,
    LocalApiKeySchema,
    LocalApiKeyUserSchema,
    LocalApiKeyVerifierSchema,
    StaticKeySchema,
    TrustedIssuerSchema,
    UNAUTHENTICATED_SUBJECT_PATTERN,
    UnauthenticatedVerifierSchema,
    VerifierSchema
} from './schemas/auth.schema.js';
export { AuthConfigSchemaFactory } from './schemas/AuthConfigSchemaFactory.js';

export type {
    AuthConfig,
    AuthConfigInput,
    JwksKey,
    JwtVerifierConfig,
    KeyConfig,
    LocalApiKeyConfig,
    LocalApiKeyUser,
    LocalApiKeyVerifierConfig,
    StaticKey,
    TrustedIssuer,
    UnauthenticatedVerifierConfig,
    VerifierConfig
} from './schemas/auth.schema.js';

// ─── Authorization: levels mapped to IdP roles ────────────────────────────────

export { RoleMapping } from './roles/RoleMapping.js';

export type { RoleList, RoleMappingConfig } from './roles/RoleMapping.js';

// ─── Test kit ─────────────────────────────────────────────────────────────────

export { TEST_SECRET, TestTokenMinter } from './test/TestTokenMinter.js';
export { FakeTokenVerifier, TEST_METHOD } from './test/FakeTokenVerifier.js';

export type { MintTestTokenOptions } from './test/TestTokenMinter.js';

// ─── Verification ─────────────────────────────────────────────────────────────

export { JwtVerifier } from './verifiers/JwtVerifier.js';
export { UNAUTHENTICATED_ISSUER, UnauthenticatedVerifier } from './verifiers/UnauthenticatedVerifier.js';
export { LOCAL_API_KEY_ISSUER, LocalApiKeyVerifier } from './verifiers/LocalApiKeyVerifier.js';
export { StaticAlgorithmMismatchError } from './keys/StaticAlgorithmMismatchError.js';
export { StaticKeySource } from './keys/StaticKeySource.js';
export { UnknownStaticIssuerError } from './keys/UnknownStaticIssuerError.js';
export { RemoteJwksSource, SERVICE_ACCOUNT_TOKEN_PATH } from './keys/RemoteJwksSource.js';
export { CompositeKeySource } from './keys/CompositeKeySource.js';

export type { RemoteJwksSourceOptions } from './keys/RemoteJwksSource.js';
