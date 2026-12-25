import {
    HEALTH_CHECKS,
    HealthStatus,
    breakerCheck,
    type HealthCheck,
    type HealthCheckResult
} from '@radoslavirha/tsed-health';
import { HttpProviderService, type CircuitStateLike } from '@radoslavirha/tsed-http-provider';
import { CommonUtils } from '@radoslavirha/utils';
import { Inject, Injectable, ProviderScope, Scope } from '@tsed/di';
import { ExternalApi } from '../models/config/ExternalApi.enum.js';

/**
 * Reports the circuit-breaker state of knowledge-base-api, which every tool calls.
 * **`critical: false`**: a third-party dependency never gates readiness. `/health` shows `warn`;
 * `/health/ready` stays 200.
 *
 * Passive — it reads the breakers that guard real traffic, the API's and its token request's,
 * and issues no request of its own. No breaker yet (no call made, or none configured) means no
 * evidence of a fault: `pass`.
 */
@Injectable({ type: HEALTH_CHECKS })
@Scope(ProviderScope.SINGLETON)
export class UpstreamHealthCheck implements HealthCheck {
    public readonly name = 'upstream-apis';
    public readonly critical = false;

    @Inject(HttpProviderService)
    private readonly http!: HttpProviderService<ExternalApi>;

    public check(signal: AbortSignal): HealthCheckResult {
        // A failing token endpoint opens only the auth breaker: the request itself is never sent.
        const breakers = [this.http.breakers(), this.http.authBreakers()];
        const degraded: string[] = Object.values(ExternalApi).filter((api) => breakers.some((states) => this.isDegraded(api, states.get(api), signal)));

        if (CommonUtils.isEmpty(degraded)) {
            return { status: HealthStatus.Pass };
        }

        return { status: HealthStatus.Warn, detail: `degraded: ${degraded.sort().join(', ')}` };
    }

    private isDegraded(api: ExternalApi, breaker: CircuitStateLike | undefined, signal: AbortSignal): boolean {
        if (CommonUtils.isUndefined(breaker)) {
            return false;
        }

        return (breakerCheck(api, breaker).check(signal) as HealthCheckResult).status !== HealthStatus.Pass;
    }
}
