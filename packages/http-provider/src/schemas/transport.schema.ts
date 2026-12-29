import { z } from 'zod';

/**
 * A header or query parameter whose value is fixed in configuration.
 *
 * The shape a `strategy: none` provider uses: an API key that is simply a
 * literal, arriving from a Secret through the deployment's own templating. No
 * credential is produced at request time, so there is nothing to name.
 */
const StaticEntrySchema = z.strictObject({
    name: z.string().min(1).describe('Header or query parameter name.'),
    value: z.string().describe('Fixed value sent as is.')
});

/**
 * A header or query parameter carrying a credential the auth strategy produced.
 *
 * **`credential` names one of the keys the strategy returns** — for
 * `token-exchange` those are the `as` names from `tokenExtractor`, so any field
 * of any token response can be routed to any header without a code change. Two
 * entries naming two different credentials put a token in one header and a
 * refresh token in another.
 *
 * `prefix` and `suffix` wrap it. That covers `Bearer `, and a cookie's trailing
 * `; Path=/`, which is the only reason `suffix` exists.
 *
 * **Deliberately not a template string.** `value: 'Bearer {{credential}}'` could
 * express one thing more — two credentials inside a single value — and would cost
 * a placeholder that a tool rendering the configuration file may claim as its own.
 * Many use `{{ }}`: the renderer consumes the placeholder before this code sees
 * it, and one that turns an unknown name into the empty string leaves `Bearer `,
 * a silent 401 rather than a loud failure.
 *
 * If a value ever genuinely needs two credentials, a template field can be added
 * beside this one — additive, and by then its real shape will be known.
 */
const CredentialEntrySchema = z.strictObject({
    name: z.string().min(1).describe('Header or query parameter name.'),
    credential: z.string().min(1)
        .describe('Name of a credential the auth strategy produces: `value`, or for `token-exchange` an `as` name from `tokenExtractor`.'),
    prefix: z.string().optional().describe('Text put before the credential, e.g. `Bearer `.'),
    suffix: z.string().optional().describe('Text put after the credential.')
});

/**
 * Credential-bearing first: the two are told apart by which keys they carry, and
 * `strictObject` makes that unambiguous — an entry with `credential` cannot parse
 * as static, and one with `value` cannot parse as credential-bearing.
 */
export const TransportEntrySchema = z.union([CredentialEntrySchema, StaticEntrySchema]);

export const TransportHeaderSchema = TransportEntrySchema;
export const TransportQueryParamSchema = TransportEntrySchema;

export const TransportSchema = z.object({
    headers: z.array(TransportHeaderSchema).optional()
        .describe('Headers to send. Each entry carries either a fixed `value` or a `credential`.'),
    queryParams: z.array(TransportQueryParamSchema).optional()
        .describe('Query parameters to send. Each entry carries either a fixed `value` or a `credential`.')
});

/**
 * Transport for a provider with no credential-producing strategy: static
 * entries only. A `credential` entry would name a key nothing produces, so it
 * is rejected at config load instead of failing on every request.
 */
export const StaticTransportSchema = z.object({
    headers: z.array(StaticEntrySchema).optional().describe('Fixed headers to send.'),
    queryParams: z.array(StaticEntrySchema).optional().describe('Fixed query parameters to send.')
});

export type TransportStaticEntry = z.infer<typeof StaticEntrySchema>;
export type TransportCredentialEntry = z.infer<typeof CredentialEntrySchema>;
export type TransportEntry = z.infer<typeof TransportEntrySchema>;
export type TransportHeader = z.infer<typeof TransportHeaderSchema>;
export type TransportQueryParam = z.infer<typeof TransportQueryParamSchema>;
export type TransportConfig = z.infer<typeof TransportSchema>;
