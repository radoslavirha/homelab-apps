import { z } from 'zod';
import { loadRuntimeConfig } from '@radoslavirha/react-runtime';

/**
 * The dashboard's runtime configuration contract.
 *
 * Single source of truth: Vite bundles it for the browser, and esbuild bundles
 * it into the homelab-dashboard-ui-config-validator image the chart runs as an
 * initContainer before nginx starts.
 */
export const AppConfigSchema = z.object({
    title: z.string().optional()
        .describe('Title of the browser tab and of the page header. `Homelab dashboard` when left out.'),
    /**
     * `host` and `apiKey` deliberately do NOT live here. config.json is served
     * to the browser, so anything in it is public; both moved to the UNIFI_HOST
     * and SECRET_UNIFI_API_KEY env vars, which nginx consumes server-side.
     * Zod strips unknown keys, so a ConfigMap still carrying the old fields
     * parses fine — the image works against either config shape.
     */
    unifi: z.object({
        site: z.string().min(1).default('default')
            .describe('Name of the UniFi site whose DNS records are shown. Letters, digits, `-` and `_` only: the proxy answers 404 for any other name. A path segment of the controller\'s API, not a secret.')
    }).describe('Which part of the UniFi controller is read. Its address and API key are environment variables of the server and never belong in this file.'),
    /**
     * No default. The domain suffix is a deployment fact, so omitting this key
     * must fail config validation, not fall back to a pattern that matches
     * nothing real.
     */
    serverPattern: z.string()
        .refine(
            value => {
                try {
                    // parseDns.ts compiles this; a malformed pattern currently
                    // throws mid-render instead of failing the config.
                    // Capture group 1 is the server index; without one every
                    // anchor parses to NaN and all servers merge into one cluster.
                    // Appending an empty alternative makes exec('') succeed on any
                    // pattern so the group count can be read.
                    const match = new RegExp(`${value}|`).exec('');
                    return match !== null && match.length > 1;
                } catch {
                    return false;
                }
            },
            { error: 'must be a valid regular expression with a capture group for the server index' }
        )
        .describe('Regular expression (JavaScript, case-insensitive) that recognises the DNS record of a server. Capture group 1 is the number of the server, and a pattern without a group is refused. Example: `^server(\\d+)\\.example\\.com$`.'),
    scheme: z.enum(['http', 'https']).default('http')
        .describe('Scheme of the tile URLs.'),
    exclude: z.array(z.string()).default([])
        .describe('Hostnames that get no tile. The full DNS name, case-insensitive.'),
    paths: z.record(z.string(), z.string()).default({})
        .describe('Path to append to the URL of a tile, by full hostname or by its first label, case-insensitive. Example: `{ "traefik": "/dashboard" }`.')
});

export type AppConfig = z.infer<typeof AppConfigSchema>;

export const loadConfig = (): Promise<AppConfig> =>
    loadRuntimeConfig({ schema: AppConfigSchema });
