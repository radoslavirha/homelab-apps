import { describe, expect, it } from 'vitest';
import { SignJWT, generateKeyPair, exportSPKI } from 'jose';
import { JwtVerifier } from './JwtVerifier.js';
import { StaticKeySource } from '../keys/StaticKeySource.js';
import { TrustedIssuerSchema } from '../schemas/auth.schema.js';
import { TestTokenMinter, TEST_SECRET } from '../test/TestTokenMinter.js';
import { AmbiguousKeyError } from '../AmbiguousKeyError.js';
import type { IKeySource, VerificationKey } from '../IKeySource.js';
import { HeaderCredentialSource } from '../HeaderCredentialSource.js';

const ISSUER = 'https://issuer.test/';
const AUDIENCE = 'test-audience';

const issuerRow = (overrides: Record<string, unknown> = {}) =>
    TrustedIssuerSchema.parse({
        name: 'dev-local',
        issuer: ISSUER,
        audience: AUDIENCE,
        key: { source: 'value', algorithm: 'HS256', value: TEST_SECRET },
        ...overrides
    });

const verifierFor = (...rows: ReturnType<typeof issuerRow>[]) =>
    new JwtVerifier(rows, new StaticKeySource(rows));

describe('JwtVerifier — the HS256 round trip', () => {
    it('verifies a token minted for it and yields a principal', async () => {
        const row = issuerRow();
        const token = await TestTokenMinter.mint({ claims: { roles: ['qr-manager.admin'], preferred_username: 'claude' } });

        const outcome = await verifierFor(row).verify(token);

        expect(outcome).toMatchObject({
            reason: 'ok',
            principal: {
                subject: 'test-subject',
                kind: 'human',
                displayName: 'claude',
                roles: ['qr-manager.admin'],
                issuer: ISSUER
            }
        });
    });

    it('hands over the verified payload as claims, beside the principal', async () => {
        expect.assertions(2);

        const outcome = await verifierFor(issuerRow()).verify(await TestTokenMinter.mint({ claims: { azp: 'a-client', scope: 'openid' } }));

        expect(outcome).toHaveProperty('claims', expect.objectContaining({
            iss: ISSUER,
            sub: 'test-subject',
            azp: 'a-client',
            scope: 'openid',
            exp: expect.any(Number)
        }));
        expect(outcome).not.toHaveProperty('principal.claims');
    });

    it('stamps subjectKind from the issuer row, not from the token', async () => {
        const row = issuerRow({ subjectKind: 'service' });
        const outcome = await verifierFor(row).verify(await TestTokenMinter.mint({ claims: { kind: 'human' } }));

        expect(outcome).toHaveProperty('principal.kind', 'service');
    });

    it('reads roles from the configured claim', async () => {
        const row = issuerRow({ rolesClaim: 'groups' });
        const outcome = await verifierFor(row).verify(await TestTokenMinter.mint({ claims: { groups: ['a'], roles: ['b'] } }));

        expect(outcome).toHaveProperty('principal.roles', ['a']);
    });

    it('treats a missing roles claim as no roles, not an error', async () => {
        const outcome = await verifierFor(issuerRow()).verify(await TestTokenMinter.mint());

        expect(outcome).toHaveProperty('principal.roles', []);
    });

    it('drops non-string role entries rather than coercing them', async () => {
        const outcome = await verifierFor(issuerRow()).verify(await TestTokenMinter.mint({ claims: { roles: ['a', 1, null] } }));

        expect(outcome).toHaveProperty('principal.roles', ['a']);
    });
});

describe('JwtVerifier — refusals', () => {
    it('reports an empty credential as missing, not invalid', async () => {
        expect(await verifierFor(issuerRow()).verify('')).toEqual({ reason: 'missing' });
        expect(await verifierFor(issuerRow()).verify('   ')).toEqual({ reason: 'missing' });
    });

    it('reports garbage as invalid', async () => {
        expect((await verifierFor(issuerRow()).verify('not-a-jwt')).reason).toBe('invalid');
    });

    it('reports an unconfigured issuer as unknown-issuer', async () => {
        const outcome = await verifierFor(issuerRow()).verify(await TestTokenMinter.mint({ issuer: 'https://elsewhere.test/' }));

        expect(outcome.reason).toBe('unknown-issuer');
        expect(outcome).toHaveProperty('detail', expect.stringContaining('elsewhere.test'));
    });

    it('reports a token minted for another audience as wrong-audience', async () => {
        const outcome = await verifierFor(issuerRow()).verify(await TestTokenMinter.mint({ audience: 'someone-else' }));

        expect(outcome.reason).toBe('wrong-audience');
    });

    it('reports an expired token as invalid', async () => {
        const outcome = await verifierFor(issuerRow()).verify(await TestTokenMinter.mint({ expiresIn: '-5m' }));

        expect(outcome.reason).toBe('invalid');
    });

    it('reports a token with no exp claim as invalid, never as a token that lives forever', async () => {
        const token = await new SignJWT({})
            .setProtectedHeader({ alg: 'HS256' })
            .setIssuer(ISSUER)
            .setAudience(AUDIENCE)
            .setSubject('test-subject')
            .sign(new TextEncoder().encode(TEST_SECRET));

        const outcome = await verifierFor(issuerRow()).verify(token);

        expect(outcome.reason).toBe('invalid');
    });

    it('reports a token signed with the wrong secret as invalid', async () => {
        const outcome = await verifierFor(issuerRow()).verify(await TestTokenMinter.mint({ secret: 'a-different-secret-000000000000' }));

        expect(outcome.reason).toBe('invalid');
    });

    it('refuses a token with no sub rather than inventing a subject', async () => {
        // Minted by hand: TestTokenMinter.mint always sets a subject.
        const token = await new SignJWT({})
            .setProtectedHeader({ alg: 'HS256' })
            .setIssuedAt()
            .setIssuer(ISSUER)
            .setAudience(AUDIENCE)
            .setExpirationTime('1h')
            .sign(new TextEncoder().encode(TEST_SECRET));

        const outcome = await verifierFor(issuerRow()).verify(token);

        expect(outcome).toEqual({ reason: 'invalid', detail: 'token carries no sub claim' });
    });

    it('refuses a token with no iss, because no trust source can be selected', async () => {
        const token = await new SignJWT({})
            .setProtectedHeader({ alg: 'HS256' })
            .setSubject('s')
            .setExpirationTime('1h')
            .sign(new TextEncoder().encode(TEST_SECRET));

        expect(await verifierFor(issuerRow()).verify(token)).toEqual({
            reason: 'invalid',
            detail: 'token carries no iss claim'
        });
    });
});

describe('JwtVerifier — algorithm confusion', () => {
    it('refuses an HS256 token when the issuer is configured for RS256', async () => {
        // The classic attack: sign with the RSA public key as an HMAC secret and
        // hope the verifier trusts the header's `alg`.
        const { publicKey } = await generateKeyPair('RS256');
        const spki = await exportSPKI(publicKey);
        const row = issuerRow({ key: { source: 'value', algorithm: 'RS256', value: spki } });

        const forged = await new SignJWT({})
            .setProtectedHeader({ alg: 'HS256' })
            .setSubject('attacker')
            .setIssuer(ISSUER)
            .setAudience(AUDIENCE)
            .setExpirationTime('1h')
            .sign(new TextEncoder().encode(spki));

        const outcome = await verifierFor(row).verify(forged);

        // `invalid`, specifically — a forged token is the credential's fault.
        // Reporting it as `indeterminate` would file an attack under "the IdP
        // might be down".
        expect(outcome.reason).toBe('invalid');
    });

    it('verifies a genuine RS256 token against a PEM public key', async () => {
        const { publicKey, privateKey } = await generateKeyPair('RS256');
        const row = issuerRow({ key: { source: 'value', algorithm: 'RS256', value: await exportSPKI(publicKey) } });

        const token = await new SignJWT({})
            .setProtectedHeader({ alg: 'RS256' })
            .setSubject('rs256-subject')
            .setIssuer(ISSUER)
            .setAudience(AUDIENCE)
            .setExpirationTime('1h')
            .sign(privateKey);

        expect(await verifierFor(row).verify(token)).toHaveProperty('principal.subject', 'rs256-subject');
    });
});

describe('JwtVerifier — a JWKS-backed row', () => {
    it('takes its algorithm allowlist from the jwks row, not from the token header', async () => {
        // The key comes from a stand-in source; what is under test is that the
        // allowlist is read from `key.algorithms` when the row is jwks-backed.
        const { publicKey, privateKey } = await generateKeyPair('ES256');
        const row = issuerRow({ key: { source: 'jwks', uri: 'https://idp.test/jwks', algorithms: ['RS256', 'ES256'] } });
        const keys: IKeySource = { getKey: () => Promise.resolve(publicKey) };
        const token = await new SignJWT({})
            .setProtectedHeader({ alg: 'ES256' })
            .setSubject('test-subject')
            .setIssuer(ISSUER)
            .setAudience(AUDIENCE)
            .setExpirationTime('1h')
            .sign(privateKey);

        const outcome = await new JwtVerifier([row], keys).verify(token);

        expect(outcome).toHaveProperty('principal.subject', 'test-subject');
    });

    it('refuses a token whose algorithm is outside the jwks allowlist', async () => {
        const row = issuerRow({ key: { source: 'jwks', uri: 'https://idp.test/jwks', algorithms: ['RS256'] } });
        const keys: IKeySource = { getKey: () => Promise.resolve(new TextEncoder().encode(TEST_SECRET)) };

        expect((await new JwtVerifier([row], keys).verify(await TestTokenMinter.mint())).reason).toBe('invalid');
    });
});

describe('JwtVerifier — key source failures', () => {
    it('reports an unreachable key source as indeterminate, never as invalid', async () => {
        // The distinction the whole outcome type exists for: an IdP outage must
        // not read as a wave of bad tokens.
        const unreachable: IKeySource = {
            getKey: () => Promise.reject(new Error('JWKS fetch timed out'))
        };
        const row = issuerRow();

        const outcome = await new JwtVerifier([row], unreachable).verify(await TestTokenMinter.mint());

        expect(outcome).toEqual({ reason: 'indeterminate', detail: 'JWKS fetch timed out' });
    });

    it('survives a key source that rejects with something that is not an Error', async () => {
        const odd: IKeySource = { getKey: () => Promise.reject('boom') };

        const outcome = await new JwtVerifier([issuerRow()], odd).verify(await TestTokenMinter.mint());

        expect(outcome).toEqual({ reason: 'indeterminate', detail: 'boom' });
    });

    it('does not report a malformed static PEM, a configuration fault, as indeterminate (503)', async () => {
        // The schema refuses this row. The verifier must be right about it without the schema too.
        const row = { ...issuerRow(), key: { source: 'value', algorithm: 'RS256', value: 'not a pem' } } as const;
        const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
        const token = `${b64({ alg: 'RS256' })}.${b64({ iss: ISSUER })}.c2ln`;

        expect((await verifierFor(row).verify(token)).reason).not.toBe('indeterminate');
    });
});

describe('JwtVerifier — several candidate keys', () => {
    const WRONG_SECRET = 'wrong-secret-not-a-real-key-00000';

    /**
     * A source that, like a JWKS during rotation, cannot choose between keys.
     * `yielded` counts how many candidates the verifier actually asked for.
     */
    const ambiguous = (...secrets: string[]) => {
        const state = { yielded: 0 };
        const keys: IKeySource = {
            getKey: () => {
                async function* candidates(): AsyncGenerator<VerificationKey> {
                    for (const secret of secrets) {
                        state.yielded++;
                        yield TestTokenMinter.secretBytes(secret);
                    }
                }
                return Promise.reject(new AmbiguousKeyError('multiple matching keys found', candidates()));
            }
        };
        return { keys, state };
    };

    it('tries each candidate until one verifies the signature', async () => {
        expect.assertions(1);
        const { keys } = ambiguous(WRONG_SECRET, TEST_SECRET);

        const outcome = await new JwtVerifier([issuerRow()], keys).verify(await TestTokenMinter.mint());

        expect(outcome).toHaveProperty('principal.subject', 'test-subject');
    });

    it('refuses as invalid when no candidate verifies the signature', async () => {
        expect.assertions(1);
        const { keys } = ambiguous(WRONG_SECRET, 'another-wrong-secret-000000000000');

        const outcome = await new JwtVerifier([issuerRow()], keys).verify(await TestTokenMinter.mint());

        expect(outcome).toEqual({ reason: 'invalid', detail: 'signature verification failed' });
    });

    it('reports what the matching key found, not the mismatch before it', async () => {
        expect.assertions(1);
        const { keys } = ambiguous(WRONG_SECRET, TEST_SECRET);

        const outcome = await new JwtVerifier([issuerRow()], keys).verify(
            await TestTokenMinter.mint({ audience: 'someone-else' })
        );

        expect(outcome.reason).toBe('wrong-audience');
    });

    it('stops at the key that verifies the signature, even when the token is then refused', async () => {
        expect.assertions(2);
        const { keys, state } = ambiguous(TEST_SECRET, WRONG_SECRET);

        const outcome = await new JwtVerifier([issuerRow()], keys).verify(await TestTokenMinter.mint({ expiresIn: '-5m' }));

        expect(outcome).toMatchObject({ reason: 'invalid', detail: expect.stringContaining('exp') });
        expect(state.yielded).toBe(1);
    });

    it('refuses as invalid when the source offers no usable candidate at all', async () => {
        expect.assertions(1);
        const { keys } = ambiguous();

        const outcome = await new JwtVerifier([issuerRow()], keys).verify(await TestTokenMinter.mint());

        expect(outcome).toEqual({ reason: 'invalid', detail: 'no candidate key verifies the signature' });
    });
});

describe('JwtVerifier — several trust sources', () => {
    it('matches a token to its issuer, not to position', async () => {
        const other = issuerRow({
            name: 'other',
            issuer: 'https://other.test/',
            audience: 'other-audience',
            subjectKind: 'device',
            key: { source: 'value', algorithm: 'HS256', value: 'another-secret-0000000000000000' }
        });
        const verifier = verifierFor(other, issuerRow());

        const mine = await verifier.verify(await TestTokenMinter.mint());
        const theirs = await verifier.verify(
            await TestTokenMinter.mint({
                issuer: 'https://other.test/',
                audience: 'other-audience',
                secret: 'another-secret-0000000000000000'
            })
        );

        expect(mine).toHaveProperty('principal.kind', 'human');
        expect(theirs).toHaveProperty('principal.kind', 'device');
    });
});

describe('JwtVerifier.extract', () => {
    // The mechanism knows how its credential travels; the transport does not.
    const verifier = () => new JwtVerifier([], new StaticKeySource([]));
    const from = (headers: Record<string, string>) => verifier().extract(new HeaderCredentialSource(headers));

    it('extracts the token from a bearer header', () => {
        expect(from({ authorization: 'Bearer abc.def.ghi' })).toBe('abc.def.ghi');
    });

    it('matches the scheme case-insensitively, because clients send lowercase', () => {
        expect(from({ authorization: 'bearer abc' })).toBe('abc');
        expect(from({ authorization: 'BEARER abc' })).toBe('abc');
    });

    it('finds the header whatever case the transport spelled it in', () => {
        expect(from({ Authorization: 'Bearer abc' })).toBe('abc');
    });

    it('tolerates surrounding and repeated whitespace', () => {
        expect(from({ authorization: '  Bearer   abc  ' })).toBe('abc');
    });

    it('ignores a non-bearer scheme rather than passing it on as garbage', () => {
        // Two reasons. Reaching the JWT parser, `Basic …` would be counted as
        // `invalid`, which reads as an attack rather than a client using the
        // wrong scheme. And on a route admitting several methods, "not mine"
        // must let the next verifier answer.
        expect(from({ authorization: 'Basic dXNlcjpwYXNz' })).toBeUndefined();
    });

    it('ignores a bearer scheme with no token', () => {
        expect(from({ authorization: 'Bearer' })).toBeUndefined();
        expect(from({ authorization: 'Bearer   ' })).toBeUndefined();
    });

    it('returns undefined when there is no header at all', () => {
        expect(from({})).toBeUndefined();
    });
});

describe('JwtVerifier.challenge', () => {
    it('is the bearer challenge', () => {
        const verifier = new JwtVerifier([], new StaticKeySource([]));

        expect([verifier.challenge(false), verifier.challenge(true)]).toEqual(['Bearer', 'Bearer error="invalid_token"']);
    });
});
