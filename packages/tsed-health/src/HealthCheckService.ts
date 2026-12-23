import { HealthConfigSchema, HealthRegistry, buildReport, type HealthCheck, type HealthConfig, type HealthReport } from '@radoslavirha/health';
import { Injectable, Opts, ProviderScope, Scope, injectMany } from '@tsed/di';
import { HEALTH_CHECKS } from './HEALTH_CHECKS.js';

/**
 * Resolves every provider registered under {@link HEALTH_CHECKS} and evaluates them
 * through a {@link HealthRegistry}.
 *
 * Configuration comes in through the constructor, matching `Logger` and
 * `HttpProviderService`. An app supplies it by overriding the token, the same way it
 * already overrides those:
 *
 * ```ts
 * @Injectable({ token: HealthCheckService, scope: ProviderScope.SINGLETON })
 * export class HealthProvider extends HealthCheckService {
 *   public constructor(configService: ConfigService) {
 *     super(configService.config.health);
 *   }
 * }
 * ```
 *
 * The config parameter is `@Opts`: the build emits `design:paramtypes`, and a plain config
 * object has no DI token, so without it resolving this class fails with "Given token is
 * undefined". Resolved without an override, it gets the provider options — none, so the
 * defaults apply. `@Opts` scopes the class `INSTANCE`; the `@Scope` below runs after it and
 * keeps it a singleton. An app still overrides the token to pass its own configuration.
 */
@Injectable()
@Scope(ProviderScope.SINGLETON)
export class HealthCheckService {
    private registry?: HealthRegistry;

    public constructor(@Opts protected readonly config: HealthConfig = {}) {}

    /**
     * Evaluates every check once, returning both the readiness verdict and the report.
     *
     * Returned together deliberately: `/health/ready` needs both, and the registry's
     * cache would mask a double evaluation rather than prevent it.
     */
    public async evaluate(): Promise<{ ready: boolean; report: HealthReport }> {
        const registry = this.get();
        const { ready, evaluated } = await registry.evaluate();

        return { ready, report: buildReport(evaluated, HealthConfigSchema.parse(this.config).exposeDetail) };
    }

    /** Full `application/health+json` report. */
    public report(): Promise<HealthReport> {
        return this.get().report();
    }

    /** The registered checks, in registration order. Exposed for assertions and logging. */
    public checks(): readonly HealthCheck[] {
        return injectMany<HealthCheck>(HEALTH_CHECKS);
    }

    /**
     * Built lazily: providers register as their modules are imported, so the container is
     * not necessarily complete when this service is constructed.
     */
    private get(): HealthRegistry {
        this.registry ??= new HealthRegistry(this.checks(), this.config);
        return this.registry;
    }
}
