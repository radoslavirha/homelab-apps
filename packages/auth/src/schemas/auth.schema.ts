import { z } from 'zod';
import { PublicKeyPem } from '../keys/PublicKeyPem.js';
import { PrincipalKind } from '../PrincipalKind.js';
import { VerifierType } from '../VerifierType.js';

/** 2^31 - 1: Node fires a timer with a longer delay after 1 ms. */
const MAX_TIMER_MS = 2_147_483_647;

/** Signature algorithms verified with a public key. `ML-DSA-*` is left out: Node calls it experimental. */
const PUBLIC_KEY_ALGORITHMS = [
    'RS256',
    'RS384',
    'RS512',
    'PS256',
    'PS384',
    'PS512',
    'ES256',
    'ES384',
    'ES512',
    'EdDSA',
    'Ed25519'
] as const;

/** Algorithms verified with a shared secret. Never in a JWKS, whose keys anybody may read. */
const SECRET_ALGORITHMS = ['HS256', 'HS384', 'HS512'] as const;

/**
 * An inline key, carried in the configuration itself.
 *
 * This is what lets a local configuration be a real *issuer row* rather than a
 * bypass flag: development verifies against an HS256 secret, so the code
 * exercised locally is the code that runs in production, the 401 path included.
 *
 * It fails closed in a way a disable flag does not: a leftover dev issuer row is
 * exploitable only by someone who also holds the dev secret, where a leftover
 * disable flag *is* the whole vulnerability.
 */
export const StaticKeySchema = z.object({
    source: z.literal('value').describe('Inline key, carried in the configuration itself.'),
    /**
     * Algorithm this key is for, and the only one accepted from this issuer.
     *
     * Singular and required, because it is also the allowlist. Trusting the
     * algorithm named in the JWS header is the classic JWT failure — `alg:
     * none`, or an RSA public key accepted as an HMAC secret.
     */
    algorithm: z.enum([...SECRET_ALGORITHMS, ...PUBLIC_KEY_ALGORITHMS]).default('HS256')
        .describe('Algorithm this key is for, and the only one accepted from this issuer. The `alg` in the token header is never trusted on its own.'),
    /** `HS*`: the shared secret. Otherwise: a PEM-encoded public key. */
    value: z.string().min(1)
        .describe('For `HS*`: the shared secret. Otherwise: a PEM-encoded public key that fits `algorithm`, starting with `-----BEGIN PUBLIC KEY-----`.')
}).refine(
    ({ algorithm, value }) => algorithm.startsWith('HS') || PublicKeyPem.fits(value, algorithm),
    {
        path: ['value'],
        // The message goes to the log, so it never repeats the value.
        error: 'is not a public key that fits `algorithm`: a PEM text starting with `-----BEGIN PUBLIC KEY-----`, RSA with at least 2048 bits'
    }
);

/** Keys fetched from a remote JWKS endpoint. */
export const JwksKeySchema = z.object({
    source: z.literal('jwks').describe('Keys fetched from a remote JWKS endpoint.'),
    uri: z.url({ protocol: /^https?$/ }).describe('URL of the JWKS endpoint, `http` or `https`.'),
    /**
     * Whether the JWKS fetch itself needs a credential.
     *
     * This single field is all that Kubernetes needs: the apiserver's JWKS is not
     * anonymously readable, the IdP's is.
     */
    auth: z.enum(['none', 'serviceAccountToken']).default('none')
        .describe('Credential for the JWKS fetch itself. `serviceAccountToken` sends the pod\'s Kubernetes service account token, for the apiserver JWKS, which is not anonymously readable.'),
    /** Signature algorithms accepted from this issuer. An allowlist, always. */
    algorithms: z.array(z.enum(PUBLIC_KEY_ALGORITHMS))
        .min(1, 'at least one algorithm is needed; with none no token could ever be accepted')
        .default(['RS256'])
        .describe('Signature algorithms accepted from this issuer (an allowlist). At least one.'),
    /** How long a fetched key set is reused, so the IdP is not on every request's path. */
    cacheTtlSeconds: z.number().int().positive().default(300)
        .describe('How long a fetched key set is reused, in seconds.'),
    /**
     * Floor on how often a key set may be refetched, independent of the cache
     * age above.
     *
     * The cache says when a key set is stale; this says how fast a *miss* may
     * force a refetch. Without it, a stream of tokens carrying an unknown `kid`
     * becomes a fetch per request — a bad token turned into a denial of service
     * against the IdP.
     */
    refreshCooldownMs: z.number().int().positive().default(30_000)
        .describe('Minimum time between two key set fetches, in ms, so tokens with an unknown `kid` cannot force a fetch per request.'),
    /**
     * Hard ceiling on the fetch. Required, because the failure mode is the
     * point: a JWKS endpoint that never answers turns every request into a hang
     * rather than a refusal, exhausting the connection pool and taking down
     * routes that need no authentication at all.
     */
    timeoutMs: z.number().int().positive().max(MAX_TIMER_MS).default(3000)
        .describe('Time limit for one JWKS fetch, in ms.')
});

export const KeySchema = z.discriminatedUnion('source', [StaticKeySchema, JwksKeySchema])
    .describe('Key that verifies token signatures from this issuer.');

/**
 * One trust source: an issuer we are willing to believe, and the terms.
 *
 * A cluster is a row here, not a code path, and so is another IdP.
 */
export const TrustedIssuerSchema = z.object({
    /**
     * Operator-facing label. Not matched against anything — it exists so the
     * boot-time log can name each trusted issuer, which is the answer to "why
     * is my token rejected" nine times in ten.
     */
    name: z.string().min(1)
        .describe('Label for this issuer in the boot log. Not matched against anything.'),
    /**
     * Exact `iss` value to match, compared as a string.
     *
     * Never normalised, and in particular the trailing slash is never stripped:
     * many issuers carry one, and `iss` comparison is exact. A helpful
     * normalisation here would silently accept a token from a different issuer.
     */
    issuer: z.string().min(1)
        .describe('Exact `iss` value to match, compared as a string. Never normalised: a trailing slash matters.'),
    /**
     * Audience this service answers to. A token minted for another service must
     * be refused even though its signature is perfectly valid — that refusal is
     * the only thing standing between "a token" and "a token for us".
     */
    audience: z.string().min(1)
        .describe('Audience (`aud`) this service answers to. Tokens minted for another audience are refused.'),
    key: KeySchema,
    /**
     * Which caller class tokens from this issuer represent. Stamped onto the
     * `Principal`; a property of the trust source, not of the token.
     */
    subjectKind: z.enum(PrincipalKind).default(PrincipalKind.Human)
        .describe('Caller class that tokens from this issuer represent, stamped onto the principal.'),
    /**
     * Claim to read roles from. The Kubernetes apiserver has no such claim, so a
     * token without it yields an empty list rather than an error.
     */
    rolesClaim: z.string().min(1).default('roles')
        .describe('Token claim the roles are read from. A token without it has no roles.')
});

/**
 * Settings for a `bearer-jwt` verifier.
 *
 * The `type` discriminates it from the other verifier kinds an entry could hold;
 * the entry's *name* is the key it is filed under in the `auth` block, and is
 * chosen by the service. Two entries may share this type — one
 * trusting the IdP, another trusting a cluster — and a route admits one by name
 * without admitting the other.
 */
export const JwtVerifierSchema = z.object({
    type: z.literal(VerifierType.BearerJwt).describe('Verify a bearer JWT from the `Authorization` header.'),
    /**
     * Trust sources, in no particular order — a token is matched to one by its
     * `iss`, never by position.
     *
     * At least one, because an entry that trusts nobody rejects every request.
     * Refusing the config is one loud startup error; accepting it is a service
     * that is up, healthy, and turning away all traffic — which reads as a
     * network fault and gets debugged for an hour.
     */
    trustedIssuers: z.array(TrustedIssuerSchema)
        .min(1, 'a bearer-jwt verifier needs at least one trusted issuer; with none it could never verify anything')
        .superRefine((issuers, ctx) => {
            // A verifier looks sources up by `iss`; a repeated issuer would let the later row
            // silently replace the earlier one, quietly changing who is trusted.
            const seen = new Set<string>();
            issuers.forEach((trusted, index) => {
                if (seen.has(trusted.issuer)) {
                    ctx.addIssue({
                        code: z.ZodIssueCode.custom,
                        path: [index, 'issuer'],
                        message: `duplicate trusted issuer '${trusted.issuer}'; each issuer may appear once per entry`
                    });
                }
                seen.add(trusted.issuer);
            });
        })
        .describe('Issuers whose tokens are accepted. At least one; each `issuer` at most once. A token is matched to a row by its `iss`.')
});

/**
 * What an `unauthenticated` entry's subject must look like — the configured
 * default and any value read from `subjectHeader` alike.
 *
 * Downstream the subject becomes an `On-Behalf-Of` header and a commit trailer,
 * so it is a short single-line token: no whitespace, no newline.
 */
export const UNAUTHENTICATED_SUBJECT_PATTERN = /^[\w.@+-]{1,150}$/;

/**
 * Settings for an `unauthenticated` verifier: no credential is checked, and every
 * request is admitted as one principal holding all of `roles`.
 *
 * Chosen per entry, deliberately — mostly for testing without an IdP. Nothing grants
 * it implicitly: it exists only where a config names `"type": "unauthenticated"`.
 */
export const UnauthenticatedVerifierSchema = z.object({
    type: z.literal(VerifierType.Unauthenticated)
        .describe('No credential is checked: every request is admitted as one principal holding all of `roles`. Meant for testing without an IdP; the boot log warns about it.'),
    /**
     * Every role every request gets. At least one, because an entry that grants
     * nothing would admit callers to a route only to answer `403` on every
     * `@RequireRoles` — a config mistake better caught at boot.
     */
    roles: z.array(z.string().min(1))
        .min(1, 'an unauthenticated verifier needs at least one role; every request is given all of them')
        .describe('Roles every request is given. At least one.'),
    /** The principal's `subject` when no usable `subjectHeader` value arrives. */
    defaultSubject: z.string().regex(UNAUTHENTICATED_SUBJECT_PATTERN)
        .describe('Subject of the principal when no usable `subjectHeader` value arrives.'),
    /**
     * Header whose value, when present and matching
     * `UNAUTHENTICATED_SUBJECT_PATTERN`, becomes the subject instead of
     * `defaultSubject` (e.g. `X-User`). Absent or malformed falls back to the
     * default; it never refuses a request.
     *
     * **Unverified.** Any caller can put any name in it. It is a label for logs
     * and commit attribution, never an identity and never a basis for access.
     */
    subjectHeader: z.string().min(1).optional()
        .describe('Header whose value, when present and matching the subject pattern, becomes the subject (e.g. `X-User`). Unverified: a label for logs and attribution, never a basis for access.'),
    /** Which caller class the principal is. Stamped onto the `Principal`. */
    subjectKind: z.enum(PrincipalKind).default(PrincipalKind.Human)
        .describe('Caller class of the principal.')
});

/**
 * Where one user's API key comes from. A secret, so it is meant to arrive as a
 * mounted file or an environment variable rather than sit in `config.json`.
 */
export const LocalApiKeySchema = z.discriminatedUnion('source', [
    z.object({
        source: z.literal('value').describe('Key carried in the configuration. Set it from a secret, e.g. through an environment variable.'),
        value: z.string().min(1).describe('The key itself.')
    }),
    z.object({
        source: z.literal('file').describe('Key read from a file at boot, e.g. a Docker secret.'),
        path: z.string().min(1).describe('File holding the key. Surrounding whitespace is ignored. A change needs a restart.')
    })
]).describe('This user\'s API key.');

/** One caller of a `local-api-key` entry. The key it is filed under is its name. */
export const LocalApiKeyUserSchema = z.object({
    key: LocalApiKeySchema,
    roles: z.array(z.string().min(1))
        .describe('Roles this user holds, the same strings an IdP would put in a token.'),
    subjectKind: z.enum(PrincipalKind).default(PrincipalKind.Human)
        .describe('Caller class of this user.')
});

/**
 * Settings for a `local-api-key` verifier: `Authorization: Bearer <key>` against a
 * fixed set of users. A workaround for running without an IdP.
 *
 * A user's name becomes the principal's `subject`, so it has the same shape as
 * an `unauthenticated` subject. Keys themselves are not checked for length,
 * format or uniqueness.
 */
export const LocalApiKeyVerifierSchema = z.object({
    type: z.literal(VerifierType.LocalApiKey)
        .describe('Match the bearer token against static per-user keys. A workaround for when there is no IdP.'),
    users: z.record(z.string().regex(UNAUTHENTICATED_SUBJECT_PATTERN), LocalApiKeyUserSchema)
        .describe('Callers, keyed by user name. The name is the principal\'s subject.')
});

/**
 * One entry of the `auth` block: whichever verifier kind it declares.
 *
 * A discriminated union on `type`, so another mechanism — an HMAC signature,
 * say — is a new member here plus a new `ITokenVerifier`, and no change to
 * any controller. Controllers name an `AuthMethod`; they never name a type.
 *
 * **The one member that admits everyone, `unauthenticated`, is explicit and named.** What
 * this schema makes unrepresentable is the *accidental* open state: an on/off
 * switch, a missing key, a default that admits everyone. None of those exist —
 * a forgotten entry still fails at boot. `unauthenticated` is a deliberate
 * per-entry choice, mostly for testing without an IdP; it names the principal
 * and roles it grants, and the boot log warns about it.
 */
export const VerifierSchema = z.discriminatedUnion('type', [JwtVerifierSchema, UnauthenticatedVerifierSchema, LocalApiKeyVerifierSchema])
    .describe('How callers of the routes guarded by this method are verified.');

/**
 * The `auth` block of a service's configuration: named entries, each declaring
 * how its callers are verified.
 *
 * ```jsonc
 * "auth": {
 *     "IDP": { "type": "bearer-jwt", "trustedIssuers": [ … ] }
 * }
 * ```
 *
 * **The names are the service's, not this package's.** They describe which
 * callers a service admits — its people, its cluster, its devices — which is
 * knowledge no shared package has. Each service declares its own enum and passes
 * it to {@link AuthConfigSchemaFactory.create}.
 *
 * This open form is the runtime's view: `Authenticator` builds whatever it finds
 * and knows nothing about which routes exist. Services should configure with
 * {@link AuthConfigSchemaFactory.create} instead, which is the form that can check
 * anything.
 *
 * The block is *only* that map. There is no wrapper key and nothing beside it —
 * no on/off switch, no route list. Either would be a state where a forgotten
 * config key leaves a service unauthenticated, or a copy of something the source
 * already says. A route is guarded by `@Authenticate()` or opened by
 * `@Anonymous()`, and both are visible next to the route rather than in a file
 * that can drift from it. (An entry of type `unauthenticated` still guards: its
 * route keeps its `@Authenticate` and role checks; only *who* is admitted is
 * decided by the configuration.)
 */
export const AuthConfigSchema = z.record(z.string(), VerifierSchema);

/** Config as **authored** — every defaulted field may be omitted. */
export type AuthConfigInput = z.input<typeof AuthConfigSchema>;

/** Config as **parsed** — every default resolved. What the runtime works with. */
export type AuthConfig = z.output<typeof AuthConfigSchema>;

export type StaticKey = z.output<typeof StaticKeySchema>;
export type JwksKey = z.output<typeof JwksKeySchema>;
export type KeyConfig = z.output<typeof KeySchema>;
export type TrustedIssuer = z.output<typeof TrustedIssuerSchema>;
export type JwtVerifierConfig = z.output<typeof JwtVerifierSchema>;
export type UnauthenticatedVerifierConfig = z.output<typeof UnauthenticatedVerifierSchema>;
export type LocalApiKeyConfig = z.output<typeof LocalApiKeySchema>;
export type LocalApiKeyUser = z.output<typeof LocalApiKeyUserSchema>;
export type LocalApiKeyVerifierConfig = z.output<typeof LocalApiKeyVerifierSchema>;
export type VerifierConfig = z.output<typeof VerifierSchema>;
