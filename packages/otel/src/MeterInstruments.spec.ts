import { metrics, type Meter } from '@opentelemetry/api';
import { AggregationTemporality, InMemoryMetricExporter, MeterProvider, PeriodicExportingMetricReader } from '@opentelemetry/sdk-metrics';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MeterInstruments } from './MeterInstruments.js';

describe('MeterInstruments', () => {
    const create = vi.fn((meter: Meter) => ({ placed: meter.createCounter('orders.placed') }));

    afterEach(() => {
        vi.clearAllMocks();
        metrics.disable();
    });

    it('Should create nothing before the first use', () => {
        new MeterInstruments('orders', create);

        expect(create).not.toHaveBeenCalled();
    });

    it('Should create the instruments once per provider', () => {
        const instruments = new MeterInstruments('orders', create);

        expect(instruments.get()).toBe(instruments.get());
        expect(create).toHaveBeenCalledOnce();
    });

    it('Should record in a provider registered after the first use', async () => {
        expect.assertions(2);
        const exporter = new InMemoryMetricExporter(AggregationTemporality.CUMULATIVE);
        const provider = new MeterProvider({ readers: [new PeriodicExportingMetricReader({ exporter })] });
        const instruments = new MeterInstruments('orders', create);

        instruments.get().placed.add(1);
        metrics.setGlobalMeterProvider(provider);
        instruments.get().placed.add(2);
        await provider.forceFlush();

        const [scope] = exporter.getMetrics()[0].scopeMetrics;
        expect(scope.scope.name).toBe('orders');
        expect(scope.metrics[0].dataPoints[0].value).toBe(2);
        await provider.shutdown();
    });
});
