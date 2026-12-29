import { metrics } from '@opentelemetry/api';
import { CommonUtils } from '@radoslavirha/utils';
import type { Counter, MeterProvider } from '@opentelemetry/api';
import type { VerificationReason } from './VerificationOutcome.js';

export const AUTH_METER_NAME = 'auth';

/**
 * Verification outcomes, labelled by reason.
 *
 * The standing question this answers is "who is being turned away, and why" —
 * a rate of `invalid` that starts at a deploy is a broken caller, a rate of
 * `indeterminate` is an IdP that does not answer. Neither is visible in a
 * boot-time log line.
 */
export const METRIC_AUTH_VERIFICATIONS = 'auth.verifications';

export const ATTR_AUTH_OUTCOME = 'auth.outcome';
export const ATTR_AUTH_ISSUER = 'auth.issuer';

interface AuthInstruments {
    readonly verifications: Counter;
}

export class AuthTelemetry {
    private static readonly instrumentsByProvider = new WeakMap<MeterProvider, AuthInstruments>();

    /**
     * Counts one request, under the reason it is answered with. A request on a route
     * that admits several methods is still one.
     *
     * The `reason` values are `VerificationReason`'s own strings, used verbatim —
     * the same vocabulary the logs and the HTTP status mapping use.
     *
     * `issuer` is included only when one matched. An unknown issuer would otherwise
     * let anybody create unbounded label values by sending tokens with made-up
     * `iss` claims, which is a cardinality bomb aimed straight at the metrics
     * backend.
     */
    public static recordVerification(reason: VerificationReason, issuer?: string): void {
        AuthTelemetry.instruments().verifications.add(1, {
            [ATTR_AUTH_OUTCOME]: reason,
            ...(CommonUtils.isUndefined(issuer) ? {} : { [ATTR_AUTH_ISSUER]: issuer })
        });
    }

    /**
     * Instruments, built once per meter provider.
     *
     * The metrics API has **no proxy provider**, unlike the trace API:
     * `metrics.getMeter()` resolves against whatever is registered *at call time*,
     * and an instrument created before the SDK starts is bound to the no-op
     * provider forever. Building these in a constructor would therefore silently
     * disable every auth metric depending on construction order. Keying the cache
     * on the provider fixes it in both directions — no-op instruments are discarded
     * the moment a real provider registers — and keeps the hot path to one
     * `WeakMap` lookup.
     */
    private static instruments(): AuthInstruments {
        const provider = metrics.getMeterProvider();
        const cached = AuthTelemetry.instrumentsByProvider.get(provider);
        if (cached) {
            return cached;
        }

        const meter = metrics.getMeter(AUTH_METER_NAME);
        const created: AuthInstruments = {
            verifications: meter.createCounter(METRIC_AUTH_VERIFICATIONS, {
                description: 'Requests to guarded routes, by the outcome of their verification.',
                unit: '{verification}'
            })
        };

        AuthTelemetry.instrumentsByProvider.set(provider, created);
        return created;
    }
}
