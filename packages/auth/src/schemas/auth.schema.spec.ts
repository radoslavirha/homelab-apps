import { generateKeyPairSync } from 'node:crypto';
import { AuthConfigSchemaFactory } from './AuthConfigSchemaFactory.js';
import { describe, expect, it } from 'vitest';
import { VerifierType } from '../VerifierType.js';
import { TEST_METHOD } from '../test/FakeTokenVerifier.js';
import {
    AuthConfigSchema,
    JwtVerifierSchema,
    KeySchema,
    LocalApiKeyVerifierSchema,
    TrustedIssuerSchema,
    UNAUTHENTICATED_SUBJECT_PATTERN,
    UnauthenticatedVerifierSchema
} from './auth.schema.js';

const staticKey = { source: 'value' as const, algorithm: 'HS256', value: 'local-dev-secret' };
const jwksKey = { source: 'jwks' as const, uri: 'https://auth.test/jwks' };

const entry = (...trustedIssuers: unknown[]) => ({ type: VerifierType.BearerJwt, trustedIssuers });

const devIssuer = {
    name: 'dev-local',
    issuer: 'dev',
    key: staticKey,
    audience: 'qr-manager-api',
    subjectKind: 'service'
};

describe('AuthConfigSchema', () => {
    it('accepts an empty object, which configures nothing rather than disabling anything', () => {
        expect(AuthConfigSchema.parse({})).toEqual({});
    });

    it('is only the method map — no switch, no route list, nothing beside it', () => {
        // Each of these would be either a state where a forgotten key leaves a
        // service unauthenticated, or a copy of something the source already says. The open form cannot judge a *key* — the
        // names are the service's — but every value must be a real verifier, so
        // none of these parses.
        for (const stray of [{ mode: 'disabled' }, { enabled: false }, { anonymousRoutes: ['/health'] }]) {
            expect(() => AuthConfigSchema.parse(stray)).toThrow();
        }
    });

    it('takes any name, because the names belong to the service', () => {
        expect(AuthConfigSchema.parse({ ANYTHING: entry(devIssuer) })).toHaveProperty('ANYTHING');
    });

    it('files each verifier under its method, so one method appears at most once', () => {
        const parsed = AuthConfigSchema.parse({ [TEST_METHOD]: entry(devIssuer) });

        expect(parsed[TEST_METHOD]).toHaveProperty(['trustedIssuers', 0], expect.objectContaining({
            name: 'dev-local',
            issuer: 'dev',
            audience: 'qr-manager-api',
            subjectKind: 'service',
            rolesClaim: 'roles'
        }));
    });

    it('rejects an entry whose verifier type nothing implements', () => {
        expect(() => AuthConfigSchema.parse({ [TEST_METHOD]: { type: 'dummy' } })).toThrow();
    });
});

describe('AuthConfigSchemaFactory.create', () => {
    const schema = AuthConfigSchemaFactory.create([TEST_METHOD]);

    it('requires every method the service names, failing at boot rather than at a request', () => {
        // The whole reason the block is a map: a missing key can be required,
        // where a missing array element can only be counted after the fact.
        expect(() => schema.parse({})).toThrow(new RegExp(TEST_METHOD));
    });

    it('accepts a config that supplies them', () => {
        expect(schema.parse({ [TEST_METHOD]: entry(devIssuer) })[TEST_METHOD]).toHaveProperty('trustedIssuers.length', 1);
    });

    it('rejects a name the service did not declare, so a typo is not a silent no-op', () => {
        // Strict where the open form cannot be: here the key set is known, and a
        // stripped `USRE` would leave the service with no verifier at all.
        expect(() => schema.parse({ [TEST_METHOD]: entry(devIssuer), TYPO: entry(devIssuer) }))
            .toThrow(/Unrecognized key/);
    });

    it('names the missing path, so the error says which key to add', () => {
        const result = schema.safeParse({});

        expect(result.success).toBe(false);
        expect(result.error?.issues[0]?.path).toEqual([TEST_METHOD]);
    });

    it('builds an empty schema for a service that guards nothing', () => {
        expect(AuthConfigSchemaFactory.create([]).parse({})).toEqual({});
    });
});

describe('JwtVerifierSchema', () => {
    it('refuses a verifier that trusts nobody, since it could never verify anything', () => {
        // Loud at boot beats a service that is up, healthy, and refusing all
        // traffic — which reads as a network fault and gets debugged for an hour.
        expect(() => JwtVerifierSchema.parse(entry())).toThrow(/at least one trusted issuer/);
    });

    it('refuses two trusted issuers with the same iss, since the later one would silently replace the earlier', () => {
        const other = { ...devIssuer, name: 'dev-other', audience: 'other-api' };

        expect(() => JwtVerifierSchema.parse(entry(devIssuer, other))).toThrow(/duplicate trusted issuer 'dev'/);
        expect(() => AuthConfigSchema.parse({ [TEST_METHOD]: entry(devIssuer, other) })).toThrow(/duplicate trusted issuer/);
    });

    it('lets two entries share a type, which is why the name is not the mechanism', () => {
        // With one list per mechanism a cluster's ServiceAccount token would be
        // accepted anywhere a human's is.
        const schema = AuthConfigSchemaFactory.create([TEST_METHOD]);
        const parsed = schema.parse({ [TEST_METHOD]: entry(devIssuer) });

        expect(parsed[TEST_METHOD].type).toBe(VerifierType.BearerJwt);
    });
});

describe('TrustedIssuerSchema', () => {
    const minimal = { name: 'idp', issuer: 'https://auth.test/app/', audience: 'my-api', key: staticKey };

    it('defaults subjectKind and rolesClaim', () => {
        const parsed = TrustedIssuerSchema.parse(minimal);

        expect(parsed.subjectKind).toBe('human');
        expect(parsed.rolesClaim).toBe('roles');
    });

    it('never strips the trailing slash from the issuer', () => {
        expect(TrustedIssuerSchema.parse(minimal).issuer).toBe('https://auth.test/app/');
    });

    it('requires a name, because the boot log identifies issuers by it', () => {
        expect(() => TrustedIssuerSchema.parse({ ...minimal, name: undefined })).toThrow();
        expect(() => TrustedIssuerSchema.parse({ ...minimal, name: '' })).toThrow();
    });

    it('requires an audience, because a valid token minted for someone else must be refused', () => {
        expect(() => TrustedIssuerSchema.parse({ ...minimal, audience: undefined })).toThrow();
        expect(() => TrustedIssuerSchema.parse({ ...minimal, audience: '' })).toThrow();
    });

    it('rejects an empty rolesClaim, which no token can have', () => {
        expect(() => TrustedIssuerSchema.parse({ ...minimal, rolesClaim: '' })).toThrow(/rolesClaim/);
    });

    it('rejects an empty issuer', () => {
        expect(() => TrustedIssuerSchema.parse({ ...minimal, issuer: '' })).toThrow();
    });

    it('accepts the service and device caller classes', () => {
        expect(TrustedIssuerSchema.parse({ ...minimal, subjectKind: 'service' }).subjectKind).toBe('service');
        expect(TrustedIssuerSchema.parse({ ...minimal, subjectKind: 'device' }).subjectKind).toBe('device');
        expect(() => TrustedIssuerSchema.parse({ ...minimal, subjectKind: 'robot' })).toThrow();
    });
});

describe('KeySchema', () => {
    it('defaults a static key to HS256', () => {
        expect(KeySchema.parse({ source: 'value', value: 'secret' })).toEqual({
            source: 'value',
            algorithm: 'HS256',
            value: 'secret'
        });
    });

    it('rejects a static key with no value', () => {
        expect(() => KeySchema.parse({ source: 'value', value: '' })).toThrow();
    });

    it.each(['HS265', 'none', 'ML-DSA-44', ''])('rejects the algorithm %j of a static key', (algorithm) => {
        expect(() => KeySchema.parse({ source: 'value', algorithm, value: 'secret' })).toThrow(/algorithm/);
    });

    describe('a static key for a public key algorithm', () => {
        const publicKey = generateKeyPairSync('rsa', { modulusLength: 2048 }).publicKey.export({ type: 'spki', format: 'pem' }).toString();

        it('accepts a PEM public key that fits the algorithm', () => {
            expect(KeySchema.parse({ source: 'value', algorithm: 'RS256', value: publicKey })).toHaveProperty('algorithm', 'RS256');
        });

        it.each([
            ['RS256', 'a-shared-secret'],
            ['ES256', publicKey]
        ])('rejects for %s a value that does not fit, naming the key and never its value', (algorithm, value) => {
            const issue = KeySchema.safeParse({ source: 'value', algorithm, value }).error?.issues[0];

            expect(issue?.path).toEqual(['value']);
            expect(issue?.message).toContain('BEGIN PUBLIC KEY');
            expect(JSON.stringify(issue)).not.toContain(value);
        });
    });

    it('defaults a JWKS key to anonymous RS256 with a cache and a timeout', () => {
        expect(KeySchema.parse(jwksKey)).toEqual({
            source: 'jwks',
            uri: 'https://auth.test/jwks',
            auth: 'none',
            algorithms: ['RS256'],
            cacheTtlSeconds: 300,
            refreshCooldownMs: 30_000,
            timeoutMs: 3000
        });
    });

    it('accepts serviceAccountToken, which is the whole Kubernetes special case', () => {
        expect(KeySchema.parse({ ...jwksKey, auth: 'serviceAccountToken' }))
            .toHaveProperty('auth', 'serviceAccountToken');
        expect(() => KeySchema.parse({ ...jwksKey, auth: 'basic' })).toThrow();
    });

    it('always yields a JWKS timeout, so an unreachable endpoint cannot hang a request', () => {
        expect(KeySchema.parse(jwksKey)).toHaveProperty('timeoutMs', 3000);
        expect(() => KeySchema.parse({ ...jwksKey, timeoutMs: 0 })).toThrow();
        expect(() => KeySchema.parse({ ...jwksKey, timeoutMs: -1 })).toThrow();
    });

    it('rejects a JWKS timeout that a timer of Node cannot hold and would turn into 1 ms', () => {
        expect(KeySchema.parse({ ...jwksKey, timeoutMs: 2_147_483_647 })).toHaveProperty('timeoutMs', 2_147_483_647);
        expect(() => KeySchema.parse({ ...jwksKey, timeoutMs: 2_147_483_648 })).toThrow(/timeoutMs/);
    });

    it('rejects JWKS algorithms with which no token could be accepted', () => {
        // A key set is public, so a shared secret has no place in it.
        expect(() => KeySchema.parse({ ...jwksKey, algorithms: [] })).toThrow(/at least one algorithm/);
        expect(() => KeySchema.parse({ ...jwksKey, algorithms: ['HS256'] })).toThrow(/algorithms/);
        expect(() => KeySchema.parse({ ...jwksKey, algorithms: ['RS265'] })).toThrow(/algorithms/);
    });

    it('bounds how fast a miss may refetch, so unknown kids cannot hammer the IdP', () => {
        expect(KeySchema.parse(jwksKey)).toHaveProperty('refreshCooldownMs', 30_000);
        expect(() => KeySchema.parse({ ...jwksKey, refreshCooldownMs: 0 })).toThrow();
    });

    it('requires a real URL for a JWKS key', () => {
        expect(() => KeySchema.parse({ ...jwksKey, uri: 'auth.test/jwks' })).toThrow();
        expect(() => KeySchema.parse({ ...jwksKey, uri: 'ftp://auth.test/jwks' })).toThrow(/uri/);
        expect(KeySchema.parse({ ...jwksKey, uri: 'http://auth.test/jwks' })).toHaveProperty('uri', 'http://auth.test/jwks');
    });

    it('discriminates on source', () => {
        expect(() => KeySchema.parse({ source: 'file', path: '/tmp/key' })).toThrow();
    });
});

describe('UnauthenticatedVerifierSchema', () => {
    const open = { type: VerifierType.Unauthenticated, roles: ['kb.reader'], defaultSubject: 'developer' };

    it('defaults subjectKind to human and leaves subjectHeader unset', () => {
        expect(UnauthenticatedVerifierSchema.parse(open)).toEqual({ ...open, subjectKind: 'human' });
    });

    it('is a member of the verifier union, so an auth entry may name it', () => {
        expect(AuthConfigSchema.parse({ [TEST_METHOD]: open })).toHaveProperty([TEST_METHOD, 'type'], 'unauthenticated');
    });

    it('needs at least one role, since every request is given all of them', () => {
        expect(() => UnauthenticatedVerifierSchema.parse({ ...open, roles: [] })).toThrow(/at least one role/);
    });

    it('needs a defaultSubject, so the principal is never an empty name', () => {
        expect(() => UnauthenticatedVerifierSchema.parse({ ...open, defaultSubject: undefined })).toThrow();
    });

    it.each(['', 'two words', 'line\nbreak', 'a'.repeat(151)])('refuses defaultSubject %j', (defaultSubject) => {
        expect(() => UnauthenticatedVerifierSchema.parse({ ...open, defaultSubject })).toThrow();
    });

    it('accepts the subject characters an e-mail-like name needs', () => {
        expect(UNAUTHENTICATED_SUBJECT_PATTERN.test('jane.doe+kb@example-1')).toBe(true);
    });

    it('is never implied: an entry with no type is still refused', () => {
        expect(() => AuthConfigSchema.parse({ [TEST_METHOD]: { ...open, type: undefined } })).toThrow();
    });
});

describe('LocalApiKeyVerifierSchema', () => {
    const user = { key: { source: 'value', value: 'k' }, roles: ['kb.reader'] };
    const keyed = (users: Record<string, unknown>) => ({ type: VerifierType.LocalApiKey, users });

    it('is a member of the verifier union, and defaults subjectKind to human', () => {
        expect(AuthConfigSchema.parse({ [TEST_METHOD]: keyed({ jdoe: user }) }))
            .toHaveProperty([TEST_METHOD, 'users', 'jdoe', 'subjectKind'], 'human');
    });

    it('takes a key from a file', () => {
        const key = { source: 'file', path: '/run/secrets/kb_jdoe' };

        expect(LocalApiKeyVerifierSchema.parse(keyed({ jdoe: { ...user, key } }))).toHaveProperty('users.jdoe.key', key);
    });

    it.each([
        ['no key', { roles: ['kb.reader'] }],
        ['no roles', { key: user.key }],
        ['an empty inline key', { ...user, key: { source: 'value', value: '' } }],
        ['an unknown key source', { ...user, key: { source: 'jwks' } }]
    ])('refuses a user with %s', (_label, entry) => {
        expect(() => LocalApiKeyVerifierSchema.parse(keyed({ jdoe: entry }))).toThrow();
    });

    it('refuses a user name that could not be a subject', () => {
        expect(() => LocalApiKeyVerifierSchema.parse(keyed({ 'two words': user }))).toThrow();
    });
});
