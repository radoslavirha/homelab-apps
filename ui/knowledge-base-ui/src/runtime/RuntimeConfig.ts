import { z } from 'zod';
import { AuthConfigSchema, LocalApiKeyAuthConfigSchema } from '@radoslavirha/react-auth';
import { absolutePath, httpUrl, loadRuntimeConfig, stripTrailingSlash } from '@radoslavirha/react-runtime';

/**
 * The app's runtime configuration contract.
 *
 * This schema is the single source of truth: Vite bundles it for the browser,
 * and esbuild bundles it into the knowledge-base-ui-config-validator image that the
 * chart runs as an initContainer before nginx starts. A config that reaches the
 * browser has already been accepted by these exact rules.
 */
export const RuntimeConfigSchema = z.object({
    apiBaseURL: httpUrl().transform(stripTrailingSlash)
        .describe('Base URL of `knowledge-base-api`, `http` or `https`. Trailing slashes are dropped.'),
    basePath: absolutePath().default('/')
        .describe('Public path the app is served under, starting with `/`: `/` on a host of its own, `/knowledge-base` behind a path prefix. The same value as the `NGINX_BASE_PATH` environment variable of the server.'),
    /** Required, so a UI can never quietly ship with login switched off. */
    auth: z.discriminatedUnion('type', [...AuthConfigSchema.options, LocalApiKeyAuthConfigSchema])
        .describe('How users sign in. Required, so an app without sign-in cannot be deployed by leaving the block out.')
});

export type RuntimeConfig = z.infer<typeof RuntimeConfigSchema>;

export const loadConfig = (): Promise<RuntimeConfig> =>
    loadRuntimeConfig({ schema: RuntimeConfigSchema });
