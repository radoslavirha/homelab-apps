import { metrics, trace, type Meter, type Tracer } from '@opentelemetry/api';

/**
 * Returns a Meter from the global meter provider that is registered now.
 * No-op when the OpenTelemetry SDK is not initialized.
 *
 * Keep the instruments of an app in `MeterInstruments` instead: one created from a no-op meter
 * stays without effect when the SDK starts later.
 */
export const getMeter = (name: string, version?: string): Meter => {
    return metrics.getMeter(name, version);
};

/**
 * Returns a Tracer from the global tracer provider.
 * No-op when the OpenTelemetry SDK is not initialized.
 *
 * @example
 * const tracer = getTracer('device-service');
 * return tracer.startActiveSpan('fetchDevice', async (span) => {
 *     try {
 *         return await this.endpoint.getDevice(id);
 *     } catch (error) {
 *         span.recordException(error as Error);
 *         throw error;
 *     } finally {
 *         span.end();
 *     }
 * });
 */
export const getTracer = (name: string, version?: string): Tracer => {
    return trace.getTracer(name, version);
};
