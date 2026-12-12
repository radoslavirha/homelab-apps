import { BaseConfig } from '@radoslavirha/tsed-configuration';
import { createExternalApisSchema } from '@radoslavirha/tsed-http-provider';
import { z } from 'zod';
import { ExternalApi } from './ExternalApi.enum.js';
import { HealthConfigSchema } from '@radoslavirha/tsed-health';
import { MongoConfigSchema } from '@radoslavirha/tsed-mongoose';
import { MqttConfigSchema } from './MqttConfig.js';
import { PollingConfigSchema } from './PollingConfig.js';
import { LoggerOptionsSchema } from '@radoslavirha/tsed-logger';
import { OtelConfigSchema } from '@radoslavirha/otel';
import { MigrationsConfigSchema } from '@radoslavirha/tsed-migrations';
// From `@radoslavirha/auth`, not the Ts.ED wrapper that re-exports it. The
// wrapper's barrel also carries `AuthenticationService`, whose `@Injectable()`
// runs on import — so importing a pure schema factory from there registers a DI
// provider that every unit test then has to satisfy, and the failure surfaces as
// an injection error in specs that have nothing to do with authentication.
import { AuthConfigSchemaFactory } from '@radoslavirha/auth';
import { AuthMethod } from './AuthMethod.enum.js';

/**
 * Selectors for the device secret that travels in request/response bodies (`token`
 * authenticates a device on the LAN). The request
 * logger records the response before Ts.ED serializes it, so the `!simplified-spec`
 * group does not keep them out of the log. They are the *default* for
 * `logger.requests.request|response.redactPaths`; as with every redaction field a
 * configured list replaces it and an explicit `[]` opts out.
 */
export const DEVICE_SECRET_REDACT_PATHS = ['token', '*.token', '*.*.token'];

const withDeviceSecretRedaction = (raw: unknown): unknown => {
    const logger = (raw ?? {}) as Record<string, Record<string, Record<string, unknown>> | undefined>;
    const requests = logger.requests ?? {};
    const field = (name: 'request' | 'response'): Record<string, unknown> => ({
        ...requests[name],
        redactPaths: requests[name]?.redactPaths ?? DEVICE_SECRET_REDACT_PATHS
    });
    return { ...logger, requests: { ...requests, request: field('request'), response: field('response') } };
};

export const ConfigSchema = BaseConfig.extend({
    // `cachePath` (the JSON file storage) is gone. A ConfigMap still carrying it keeps parsing:
    // `BaseConfig` strips unknown keys rather than rejecting them.
    /**
     * Required and enabled: MongoDB is the only storage, so a missing or disabled block
     * fails at boot instead of starting a pod that cannot read a single device.
     *
     * `@radoslavirha/tsed-mongoose` exports only the enabled/disabled union, so the
     * intersection pins `enabled: true` — and narrows the type to the branch with a
     * required `url`.
     */
    mongodb: MongoConfigSchema.and(z.object({ enabled: z.literal(true).describe('Must be `true`: MongoDB is the only storage.') })).describe('MongoDB configuration. MongoDB is the only storage; mongodb.enabled must be true.'),
    polling: PollingConfigSchema.optional().describe('Device property polling configuration. When polling.enabled is true, subscribed properties are polled at the configured interval.'),
    // `http` (the HTTP notification sink) is gone. A ConfigMap still carrying `http.notifications`
    // keeps parsing: `BaseConfig` is a plain `z.object`, which strips unknown keys rather than
    // rejecting them, so the key is ignored. `ConfigModel.spec.ts` pins that for rolling deploys.
    externalApis: createExternalApisSchema(Object.values(ExternalApi)).describe('External APIs this service calls — base URL, auth, resilience and logging per API.'),
    mqtt: MqttConfigSchema.optional().describe('MQTT client configuration. Connection is shared by the inbound command subscriber and outbound notification publisher.'),
    // Every field is defaulted, so omitting `health` entirely is valid — additive, and
    // safe for a rolling deploy where an old pod reads a new ConfigMap or vice versa.
    health: HealthConfigSchema.optional().describe('Health endpoint configuration.'),
    logger: z.preprocess(withDeviceSecretRedaction, LoggerOptionsSchema).prefault({}).describe(
        'Logger configuration. `logger.requests.request.redactPaths` and `logger.requests.response.redactPaths` default to '
        + `\`${JSON.stringify(DEVICE_SECRET_REDACT_PATHS)}\` (the device secret), not the \`[]\` listed in the table; `
        + 'a configured list replaces that default and an explicit `[]` opts out.'
    ),
    otel: OtelConfigSchema.optional().describe('OpenTelemetry configuration.'),
    // Optional and defaulted (`APPLY`): a ConfigMap without it parses, so old and new pods can share one.
    migrations: MigrationsConfigSchema.prefault({}).describe('Database migrations at server start: APPLY applies pending migrations; VERIFY applies nothing and refuses to start while a migration is pending. The `migrate up` command always applies.'),
    /**
     * Required, and tied to the methods this API's routes actually ask for.
     *
     * `AuthConfigSchemaFactory.create` turns each `AuthMethod` into a required key of
     * the block, so a config file that never configured `IDP` fails to parse at
     * boot naming `auth.IDP` — rather than booting healthy and answering 500 on
     * the first `@Authenticate(AuthMethod.Idp)` route. The enum here and the
     * decorators on the controllers are the same enum, which is what makes that
     * check mean anything.
     *
     * Not optional, unlike `mqtt`, `polling` and the rest above. Those default to
     * off and a missing block means "this transport is not in use"; a missing
     * `auth` block would mean "this API is open", which is the one default this
     * design refuses to have.
     */
    auth: AuthConfigSchemaFactory.create(Object.values(AuthMethod)).describe('Authentication configuration.')
});

export type ConfigModel = z.infer<typeof ConfigSchema>;
