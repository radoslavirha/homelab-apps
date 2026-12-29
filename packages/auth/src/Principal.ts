import type { PrincipalKind } from './PrincipalKind.js';

/**
 * Who is making a request, once some verifier has vouched for them.
 *
 * Every mechanism resolves to this one shape: an IdP's JWT, a cluster's
 * ServiceAccount token, an API key. Business logic, audit fields and OTel
 * attributes consume `Principal` and never learn which mechanism produced it, so
 * another mechanism is a new verifier and no change to anything downstream.
 *
 * It is meant to be logged. What else a token says is in the `claims` of the
 * decision, which are not.
 */
export interface Principal {
    /** Stable identifier for the caller. `sub` for a JWT. */
    readonly subject: string;
    /**
     * Which caller class this is, as the trust source's configuration says. It grants
     * nothing here. Audit records and metrics tell a human apart from a service by it
     * without parsing the subject, and an app may let only a service speak for others.
     */
    readonly kind: PrincipalKind;
    /** Human-friendly name, when the credential carries one. Never an identifier. */
    readonly displayName?: string;
    /** Roles as the trust source stated them, uninterpreted. What they grant is the app's decision. */
    readonly roles: readonly string[];
    /** Which trust source vouched — the `iss` value, not a friendly label. */
    readonly issuer: string;
}
