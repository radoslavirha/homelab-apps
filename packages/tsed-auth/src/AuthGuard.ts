import { AuthConfigurationError, VerificationReason } from '@radoslavirha/auth';
import { Logger } from '@radoslavirha/tsed-logger';
import { ArrayUtils, CommonUtils, StringUtils } from '@radoslavirha/utils';
import type { AuthDecision, CredentialSource, Principal } from '@radoslavirha/auth';
import { inject } from '@tsed/di';
import { Forbidden, ServiceUnavailable, Unauthorized } from '@tsed/exceptions';
import { Middleware } from '@tsed/platform-middlewares';
import { Context } from '@tsed/platform-params';
import type { PlatformContext } from '@tsed/platform-http';
import { AuthenticationService } from './AuthenticationService.js';

/**
 * Where the resolved principal is parked on the request context.
 *
 * A single well-known key rather than a property on the request object: Ts.ED
 * owns the context, and squatting on `request.user` would collide with any
 * other library that assumes the same field is theirs.
 */
export const PRINCIPAL_CONTEXT_KEY = 'auth:principal';

/**
 * Options `UseAuth` merges onto the endpoint. Read back with
 * `ctx.endpoint.store.get(AuthGuard)`.
 *
 * Ts.ED concatenates arrays and replaces scalars when a decorator on the class
 * meets one on the method. `methods` and `roles` need opposite results from that
 * one merge, and that is why their types differ.
 */
export interface AuthGuardOptions {
    /**
     * Skip authentication for this endpoint entirely.
     *
     * Set by `@Anonymous()`. It is deliberately a per-endpoint opt-**out** of a
     * guard that is otherwise applied to the whole controller: a route added
     * tomorrow inherits protection by default, where an opt-in scheme would
     * leave it open and silent.
     */
    readonly anonymous?: boolean;
    /**
     * The methods a route admits, JSON-encoded. Set by `@Authenticate(...)`.
     *
     * A **string**, so that the one on a method replaces the one of its class.
     * As a `string[]`, a class-level `@Authenticate(Idp)` and a method-level
     * `@Authenticate(ApiKey)` would merge into `['IDP', 'API_KEY']`, which is what
     * a route that deliberately admits either looks like: the route that meant to
     * *swap* its callers would silently *widen* to accept both.
     *
     * Widening is therefore always explicit and local: a route accepting two
     * methods names both, on the route.
     */
    readonly methods?: string;
    /**
     * Role requirements, one entry per `@RequireRoles(...)` that applied.
     *
     * The caller must satisfy *every* entry, and *any one* role inside an entry
     * satisfies it: "and" between decorators, "or" within one.
     *
     * Nested because of the merge. With a flat `string[]`, a class-level
     * `@RequireRoles('reader')` and a method-level `@RequireRoles('admin')` become
     * `['reader', 'admin']`, and under "any one is enough" the method that meant to
     * be *stricter* would admit readers to an admin-only route. Nested, the same
     * merge gives `[['reader'], ['admin']]`, where adding a decorator can only ever
     * narrow.
     *
     * Carried in the same store entry as `methods` rather than by a second
     * middleware, so there is no question of which guard runs first: a role
     * check that ran before authentication would refuse every request with a
     * `403` and read like a policy bug.
     *
     * Absent means authentication alone is the whole check.
     */
    readonly roles?: readonly (readonly string[])[];
}

/** A decision that refuses the caller. */
type RefusedDecision = Extract<AuthDecision, { readonly allowed: false }>;

/**
 * Turns the framework-agnostic decision into an HTTP outcome.
 *
 * All the policy lives in `Authenticator`; this class only knows how to read a
 * header, log and throw a refusal, and park the principal. That is why every
 * outcome is testable without a server.
 *
 * The caller is never told why it was refused. The log line is where the reason is.
 */
@Middleware()
export class AuthGuard {
    /**
     * Resolved per call rather than injected as a field.
     *
     * Ts.ED gives a `@Middleware()` neither constructor injection nor a working
     * `@Inject()` property here: the constructor argument arrives `undefined`,
     * and the property form resolves the token but yields `undefined` at call
     * time. Both produce a 500 where a 401 belongs, on the very first guarded
     * request. `inject()` resolves from the active container when the request is
     * actually being handled, which is the one form that works.
     *
     * Unit tests that build the guard by hand cannot see any of this, because
     * they supply the dependency themselves. The integration spec can.
     */
    protected authenticator(): AuthenticationService {
        return inject(AuthenticationService);
    }

    /** Resolved per call for the same reason as `authenticator`. */
    protected logger(): Logger {
        return inject(Logger);
    }

    async use(@Context() ctx: PlatformContext): Promise<void> {
        const options = ctx.endpoint?.store.get(AuthGuard) as AuthGuardOptions | undefined;

        // The allowlist. Explicit, per endpoint, and visible in the source next
        // to the route it opens.
        if (options?.anonymous === true) {
            return;
        }

        const methods = AuthGuard.decodeMethods(options?.methods);
        if (CommonUtils.isEmpty(methods)) {
            // The guard ran on a route that never said what it wanted verified:
            // it was wired up by hand, or by `@RequireRoles` without `@Authenticate`.
            // Loud, because the alternative is a route silently open.
            throw new AuthConfigurationError(
                'AuthGuard ran on an endpoint with no auth method; use @Authenticate(method) or @Anonymous().'
            );
        }

        // The guard hands over a way to *look* for credentials rather than a
        // credential it already extracted. Which header a method reads is the
        // verifier's business — this is what lets an API-key method be added
        // without the transport learning a second shape.
        const decision = await this.authenticator().authenticate(AuthGuard.sourceOf(ctx), methods);

        if (!decision.allowed) {
            this.logRefused(methods, decision);
            throw AuthGuard.exceptionFor(decision);
        }

        ctx.set(PRINCIPAL_CONTEXT_KEY, decision.principal);

        // Authorization, and deliberately after the principal is parked: whatever
        // reads the caller later, the request log included, sees the same one
        // whether or not the role check passed.
        if (ArrayUtils.isArray(options?.roles) && !AuthGuard.satisfies(decision.principal, options.roles)) {
            this.logger().info('Insufficient permissions', {
                event: 'AUTH_FORBIDDEN',
                subject: decision.principal.subject,
                requiredRoles: options.roles
            });

            // 403, not 401. The credential is good and re-authenticating will
            // not help — telling the caller to sign in again would send them
            // round a loop that cannot terminate.
            //
            // Nothing about which role was wanted: the caller cannot act on it,
            // and naming the role enumerates the permission model to anyone
            // holding any valid token.
            throw new Forbidden('Insufficient permissions.');
        }
    }

    /**
     * `info`, because a caller without a good credential is an ordinary event on
     * any reachable API. `warn` when nothing could be verified: that outage is ours.
     */
    private logRefused(methods: readonly string[], { reason, detail }: RefusedDecision): void {
        const level = reason === VerificationReason.Indeterminate ? 'warn' : 'info';

        this.logger()[level]('Authentication refused', { event: 'AUTH_REFUSED', methods, reason, detail });
    }

    /**
     * Adapts a Ts.ED request into the transport-neutral shape verifiers read.
     *
     * The whole of this package's knowledge about where credentials live, and it is
     * deliberately nothing: it can answer "what is header X", and every verifier
     * decides which X it wants.
     */
    private static sourceOf(ctx: PlatformContext): CredentialSource {
        return {
            header: (name: string) => ctx.request.get(name)
        };
    }

    /**
     * The methods a route admits, from the encoded store value.
     *
     * Tolerant on the way out: an unreadable value is treated as "no methods",
     * which the caller turns into the same loud configuration error as an endpoint
     * that named none — the one outcome that cannot leave a route quietly open.
     */
    public static decodeMethods(encoded: string | undefined): string[] {
        if (!StringUtils.isNotEmpty(encoded)) {
            return [];
        }

        try {
            const parsed: unknown = JSON.parse(encoded);
            return ArrayUtils.isArray(parsed) ? parsed.filter((m): m is string => StringUtils.isNotEmpty(m)) : [];
        } catch {
            return [];
        }
    }

    /** The inverse, used by `@Authenticate` and by tests that build a store by hand. */
    public static encodeMethods(methods: readonly string[]): string {
        return JSON.stringify(methods);
    }

    /**
     * Whether a principal satisfies every role requirement on the endpoint.
     *
     * "And" across the entries, "or" within one. An empty entry — `@RequireRoles()`
     * with no argument — is satisfied by anyone who signed in.
     *
     * An exact string match, with no hierarchy and no wildcard. Whether `admin`
     * implies `reader` is a question for whoever issues the roles: the token lists
     * every role its holder effectively has. Building the implication here instead
     * would mean the token no longer describes what its holder can do, and every
     * consumer would need the same ordering table to agree.
     */
    private static satisfies(principal: Principal, requirements: readonly (readonly string[])[]): boolean {
        return requirements.every(
            (anyOf) => CommonUtils.isEmpty(anyOf) || anyOf.some((role) => principal.roles.includes(role))
        );
    }

    /**
     * A `401` names how to authenticate, as RFC 9110 requires (15.5.2). A method
     * without a challenge of its own adds nothing, so the header can be missing.
     */
    private static exceptionFor({ reason, challenges }: RefusedDecision): Error {
        if (reason === VerificationReason.Indeterminate) {
            return new ServiceUnavailable('Authentication is temporarily unavailable.');
        }

        const refusal = new Unauthorized('Authentication required.');

        return CommonUtils.isEmpty(challenges) ? refusal : refusal.setHeader('WWW-Authenticate', challenges.join(', '));
    }

    /** Reads the principal a successful guard run parked on the context. */
    public static principalOf(ctx: PlatformContext): Principal | undefined {
        return ctx.get<Principal>(PRINCIPAL_CONTEXT_KEY);
    }
}
