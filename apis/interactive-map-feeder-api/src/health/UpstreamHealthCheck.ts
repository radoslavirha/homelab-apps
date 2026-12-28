import { CommonUtils } from '@radoslavirha/utils';
import {
    HEALTH_CHECKS,
    HealthStatus,
    type HealthCheck,
    type HealthCheckResult
} from '@radoslavirha/tsed-health';
import { HttpProviderService } from '@radoslavirha/tsed-http-provider';
import { Inject, Injectable, ProviderScope, Scope } from '@tsed/di';
import { ExternalApi } from '../models/config/ExternalApi.enum.js';

/**
 * Reports the circuit-breaker state of the upstream HTTP APIs.
 *
 * **`critical: false`, and it must stay that way.** Every dependency of this service is a
 * third-party HTTP API. Failing readiness on their behalf would remove this pod from the
 * Service's Endpoints during an outage nobody here can fix — converting someone else's
 * incident into an outage of ours, for no benefit. The upstream comes back on its own
 * schedule either way; meanwhile every other route in this app still works.
 *
 * So the state is reported, not enforced: `/health` degrades to `warn` and `/health/ready`
 * keeps answering 200. Alert on the `warn`, do not act on it in the cluster. The names in the
 * detail are the configured API keys, never a URL.
 *
 * The signal is **passive** — it reads the breaker that already guards real traffic. No
 * synthetic request is issued, so this adds no load to a service that may already be
 * struggling, and an idle upstream reports `pass` rather than raising a false alarm.
 * A key with no breaker yet (client not built, or no `circuitBreaker` configured) means
 * "no evidence", which is also `pass`.
 */
@Injectable({ type: HEALTH_CHECKS })
@Scope(ProviderScope.SINGLETON)
export class UpstreamHealthCheck implements HealthCheck {
    public readonly name = 'upstream-apis';
    public readonly critical = false;

    @Inject(HttpProviderService)
    private readonly http!: HttpProviderService<ExternalApi>;

    public check(): HealthCheckResult {
        const degraded = this.http.degraded();

        return CommonUtils.isEmpty(degraded)
            ? { status: HealthStatus.Pass }
            : { status: HealthStatus.Warn, detail: `degraded: ${degraded.join(', ')}` };
    }
}
