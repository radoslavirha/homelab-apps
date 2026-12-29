import { AuthConfigDescriber, Authenticator } from '@radoslavirha/auth';
import type { AuthConfig, AuthConfigSummary, AuthVerifiers } from '@radoslavirha/auth';
import { Logger } from '@radoslavirha/tsed-logger';
import { Inject, Injectable, ProviderScope, Scope } from '@tsed/di';

/**
 * The `Authenticator` the guard uses, which also says at start what it accepts.
 *
 * Configuration comes in through the constructor. An app supplies it by
 * overriding the token:
 *
 * ```ts
 * @Injectable({ token: AuthenticationService, scope: ProviderScope.SINGLETON })
 * export class AuthProvider extends AuthenticationService {
 *   public constructor(configService: ConfigService) {
 *     super(configService.config.auth);
 *   }
 * }
 * ```
 *
 * **The override is mandatory, not optional.** A plain config object has no
 * token in the container, so Ts.ED cannot build this class itself.
 *
 * Building a verifier per configured method is `Authenticator`'s own job, and
 * lives in `@radoslavirha/auth` where a transport without Ts.ED can reach it too.
 */
@Injectable()
@Scope(ProviderScope.SINGLETON)
export class AuthenticationService extends Authenticator {
    @Inject(Logger)
    protected readonly logger?: Logger;

    readonly #summary: AuthConfigSummary;

    public constructor(config: AuthConfig, verifiers?: AuthVerifiers) {
        super(config, verifiers);
        this.#summary = AuthConfigDescriber.describe(config);
    }

    /**
     * Logs which callers this process will accept. When a token is rejected, the
     * issuer and audience of this line are the answer nine times in ten: they have
     * to match the token's own claims exactly.
     */
    public $onReady(): void {
        const { level, message, issuers, unauthenticated } = this.#summary;

        this.logger?.[level](message, { event: 'AUTH_CONFIG', issuers, unauthenticated });
    }
}
