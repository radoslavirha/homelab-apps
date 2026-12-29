import { CommonUtils, StringUtils } from '@radoslavirha/utils';
import type { CredentialSource } from './CredentialSource.js';
import type { Credential } from './ITokenVerifier.js';

/** The scheme `Authorization: Bearer <credential>`, for the verifiers that take one. */
export class BearerHeader {
    /**
     * Anything that is not a bearer scheme returns `undefined` rather than the
     * raw header, so `Basic …` reads as "no credential for me" instead of
     * reaching a verifier as garbage and being counted as `invalid`. On a route
     * admitting several methods that distinction is what lets the right verifier
     * answer.
     *
     * The scheme is matched case-insensitively: RFC 7235 says it is, and clients
     * do send `bearer`.
     */
    public static read(source: CredentialSource): Credential | undefined {
        const header = source.header('authorization');
        if (!StringUtils.isNotEmpty(header)) {
            return undefined;
        }

        const [scheme, ...rest] = header.trim().split(/\s+/);
        if (scheme?.toLowerCase() !== 'bearer' || CommonUtils.isEmpty(rest)) {
            return undefined;
        }

        return rest.join(' ');
    }

    /**
     * RFC 6750, section 3: a request without a credential is told the scheme and no
     * error, one with a credential that was refused gets `invalid_token`. The reason
     * itself stays in the log.
     */
    public static challenge(credentialSent: boolean): string {
        return credentialSent ? 'Bearer error="invalid_token"' : 'Bearer';
    }
}
