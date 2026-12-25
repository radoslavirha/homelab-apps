import { ConfigDocs } from '@radoslavirha/tsed-configuration';
import { describe, expect, it } from 'vitest';
import { AppConfigSchema } from './RuntimeConfig.js';

const minimal = { unifi: {}, serverPattern: '^server(\\d+)\\.example\\.com$' };

const intro = [
    'The browser loads `config.json` from the server that serves the app, before the app starts. The',
    'validating container reads the same file with the same schema when the pod starts, and an invalid file',
    'stops the pod there.',
    '',
    'Everyone who can open the app can read the file, so it never holds a secret.'
].join('\n');

describe('AppConfigSchema', () => {
    it('is documented by CONFIGURATION.md', async () => {
        expect.assertions(1);

        await expect(ConfigDocs.render(AppConfigSchema, { title: 'homelab-dashboard-ui', intro }))
            .toMatchFileSnapshot('../../CONFIGURATION.md');
    });

    it('accepts a minimal config and applies defaults', () => {
        const config = AppConfigSchema.parse(minimal);

        expect(config.unifi).toEqual({ site: 'default' });
        expect(config.scheme).toBe('http');
        expect(config.exclude).toEqual([]);
        expect(config.paths).toEqual({});
    });

    it('accepts a config still carrying the old host/apiKey fields', () => {
        // Zod strips unknown keys, so this image runs against a config.json
        // that still carries the old credential fields. Keeps a stale ConfigMap
        // from failing the validating initContainer, and means the ConfigMap and
        // the image can be updated in either order.
        const result = AppConfigSchema.safeParse({
            unifi: { host: 'https://192.168.1.1', apiKey: 'stale-key', site: 'default' },
            serverPattern: '^server(\\d+)\\.example\\.com$'
        });

        expect(result.success).toBe(true);
        expect(result.data?.unifi).toEqual({ site: 'default' });
    });

    it('rejects an empty unifi.site', () => {
        expect(AppConfigSchema.safeParse({ unifi: { site: '' } }).success).toBe(false);
    });

    it('requires serverPattern — a domain suffix is a deployment fact, not something safe to default', () => {
        const result = AppConfigSchema.safeParse({ unifi: {} });

        expect(result.success).toBe(false);
    });

    it('rejects a serverPattern that is not a valid regex', () => {
        const result = AppConfigSchema.safeParse({ ...minimal, serverPattern: '^server(\\d+' });

        expect(result.success).toBe(false);
    });

    it('rejects a serverPattern without a capture group for the server index', () => {
        const result = AppConfigSchema.safeParse({ ...minimal, serverPattern: '^server\\d+\\.example\\.com$' });

        expect(result.success).toBe(false);
    });

    it('rejects an unknown scheme', () => {
        expect(AppConfigSchema.safeParse({ ...minimal, scheme: 'gopher' }).success).toBe(false);
    });

    it('never puts a config value in the error output', () => {
        const sentinel = 'sup3r-s3cret-sentinel';
        const result = AppConfigSchema.safeParse({ unifi: { site: '' }, scheme: sentinel });

        expect(result.success).toBe(false);
        expect(JSON.stringify(result.error?.issues)).not.toContain(sentinel);
    });
});
