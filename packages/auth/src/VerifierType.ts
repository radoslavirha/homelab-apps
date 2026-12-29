/**
 * How an `AuthMethod` entry's credentials are actually verified.
 *
 * The `type` field of a verifier's configuration, and the discriminant of
 * `VerifierSchema`. A new mechanism is a new member plus a new `ITokenVerifier` —
 * not a change to any controller, because controllers name an `AuthMethod` and
 * never a type.
 */
export enum VerifierType {
    /**
     * An RFC 7519 JWT presented as an RFC 6750 bearer token, verified against
     * the entry's trusted issuers.
     *
     * The transport is in the name because it is a real distinction: a route
     * loaded by an `<img src>` gets no `Authorization` header. A JWT arriving
     * somewhere else in the request is a different extraction and therefore a
     * different type, not a wider version of this one.
     *
     * Says nothing about where keys come from: an inline HS256 secret and a
     * remote JWKS are both this type, chosen per issuer by `key.source`.
     */
    BearerJwt = 'bearer-jwt',
    /**
     * No credential at all: every request is admitted as one configured
     * principal, holding every configured role.
     *
     * Mostly for testing — running a service without an IdP to verify against.
     * Anyone who can reach the service is that principal, with all its roles.
     *
     * Named, never implied. It is never a default, a missing key or a flag: an
     * entry is this type only because its config says `"type": "unauthenticated"`,
     * a forgotten `auth` entry still fails at boot, and `AuthConfigDescriber.describe`
     * raises the boot log to `warn` for as long as one is configured.
     */
    Unauthenticated = 'unauthenticated',
    /**
     * A static key presented as an RFC 6750 bearer token, matched against the
     * entry's configured users.
     *
     * A workaround for a deployment with no IdP. `bearer-jwt` against an IdP is
     * the intended setup: a key never expires, and changing one means changing
     * the configuration and restarting.
     */
    LocalApiKey = 'local-api-key'
}
