import { z } from 'zod';

/** Builds the configuration schema of one telemetry signal: on, with an address to send to, or off. */
export class SignalSchemaFactory {
    /**
     * `signal` is also the last part of the path an OTLP collector listens on for it.
     *
     * The exporters use the address as it is and add no path, so one without a path would post to `/`,
     * where a collector does not listen, and lose everything without an error.
     */
    public static create(signal: 'traces' | 'metrics' | 'logs') {
        // `abort`: Zod runs the next check also after a failed one, and `new URL()` throws on what is no address.
        const url = z.url({ protocol: /^https?$/, abort: true, error: 'must be an http or https address' })
            .refine((address) => new URL(address).pathname !== '/', {
                error: `needs a path, which is usually \`/v1/${ signal }\``
            })
            .describe(`Address of the OTLP/HTTP collector, \`http\` or \`https\`, with the path. Used as it is: usually it ends with \`/v1/${ signal }\`.`);

        return z.discriminatedUnion('enabled', [
            z.object({
                enabled: z.literal(true),
                exporter: z.object({ url }).describe(`OTLP/HTTP exporter configuration. Required when ${ signal } are enabled.`)
            }),
            // Without `enabled` the signal is off. The address of a signal that is off is not checked.
            z.object({
                enabled: z.literal(false).optional(),
                exporter: z.object({ url: z.string() }).optional()
            })
        ]);
    }
}
