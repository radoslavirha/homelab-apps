import { CommonUtils, ObjectUtils, StringUtils } from '@radoslavirha/utils';
import { createHash, timingSafeEqual } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { AuthConfigurationError } from '../AuthConfigurationError.js';
import { BearerHeader } from '../BearerHeader.js';
import { VerificationReason, type VerificationOutcome } from '../VerificationOutcome.js';
import type { CredentialSource } from '../CredentialSource.js';
import type { Credential, ITokenVerifier } from '../ITokenVerifier.js';
import type { Principal } from '../Principal.js';
import type { ApiKeyUser, ApiKeyVerifierConfig } from '../schemas/auth.schema.js';

/**
 * The `issuer` stamped on every principal an `api-key` entry admits, so it is
 * never mistaken for one an IdP vouched for.
 */
export const API_KEY_ISSUER = 'api-key';

/**
 * Matches `Authorization: Bearer <key>` against the configured users' keys.
 *
 * A workaround for a deployment with no IdP.
 *
 * Key files are read once, at construction, so a missing or empty one fails the
 * boot and a rotated one needs a restart. Only SHA-256 digests are kept: they
 * are of equal length whatever the keys are, which `timingSafeEqual` needs.
 */
export class ApiKeyVerifier implements ITokenVerifier {
    readonly #users: readonly { readonly digest: Buffer; readonly principal: Principal }[];

    public constructor(users: ApiKeyVerifierConfig['users']) {
        this.#users = Object.entries(users).map(([name, user]) => ({
            digest: ApiKeyVerifier.digestOf(ApiKeyVerifier.keyOf(name, user)),
            principal: { subject: name, kind: user.subjectKind, roles: ObjectUtils.cloneDeep(user.roles), issuer: API_KEY_ISSUER }
        }));
    }

    public extract(source: CredentialSource): Credential | undefined {
        return BearerHeader.read(source);
    }

    /** No `detail` ever carries the credential: it may be a valid key sent to the wrong service. */
    public verify(credential: Credential): Promise<VerificationOutcome> {
        if (!StringUtils.isNotEmpty(credential.trim())) {
            return Promise.resolve({ reason: VerificationReason.Missing });
        }

        const digest = ApiKeyVerifier.digestOf(credential);
        const user = this.#users.find(candidate => timingSafeEqual(candidate.digest, digest));

        return Promise.resolve(CommonUtils.notNil(user)
            ? { reason: VerificationReason.Ok, principal: { ...user.principal, roles: [...user.principal.roles] } }
            : { reason: VerificationReason.Invalid, detail: 'no user has this API key' });
    }

    private static keyOf(name: string, { key }: ApiKeyUser): string {
        if (key.source === 'value') {
            return key.value;
        }

        let contents: string;
        try {
            contents = readFileSync(key.path, 'utf8').trim();
        } catch (error) {
            throw new AuthConfigurationError(`Cannot read the API key file of user '${name}': ${(error as Error).message}`);
        }

        if (!StringUtils.isNotEmpty(contents)) {
            throw new AuthConfigurationError(`The API key file of user '${name}' is empty: ${key.path}`);
        }

        return contents;
    }

    private static digestOf(key: string): Buffer {
        return createHash('sha256').update(key).digest();
    }
}
