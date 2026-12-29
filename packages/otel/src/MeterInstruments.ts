import { metrics, type Meter, type MeterProvider } from '@opentelemetry/api';
import { CommonUtils } from '@radoslavirha/utils';
import { getMeter } from './telemetry.js';

/**
 * The instruments of one meter, created once per meter provider.
 *
 * Unlike the trace API, the metrics API has no proxy provider: `metrics.getMeter()` answers with the
 * provider registered at the time of the call, and an instrument created before the SDK starts stays
 * bound to the no-op provider for good. An instrument in a module constant or a static field would
 * then record nothing, depending on the order of imports. Here the first {@link get} after the SDK
 * has started creates the instruments again.
 *
 * @example
 * const orderInstruments = new MeterInstruments('orders', (meter) => ({
 *     placed: meter.createCounter('orders.placed', { unit: '{order}' })
 * }));
 *
 * orderInstruments.get().placed.add(1);
 */
export class MeterInstruments<T extends object> {
    private readonly byProvider = new WeakMap<MeterProvider, T>();

    public constructor(
        private readonly meterName: string,
        private readonly create: (meter: Meter) => T
    ) {}

    /**
     * The instruments of the provider that is registered now. Call it for each recording and never keep
     * the result.
     */
    public get(): T {
        const provider = metrics.getMeterProvider();
        const existing = this.byProvider.get(provider);

        if (CommonUtils.notUndefined(existing)) {
            return existing;
        }

        const created = this.create(getMeter(this.meterName));

        this.byProvider.set(provider, created);

        return created;
    }
}
