import { ConfigDocs } from '@radoslavirha/tsed-configuration';
import { describe, expect, it } from 'vitest';
import { RuntimeConfigSchema } from './RuntimeConfig.js';

const auth = {
    issuer: 'https://auth.example.com/application/o/knowledge-base-ui/',
    clientId: 'knowledge-base-ui',
    scope: 'openid profile email roles',
    redirectUri: 'https://apps.server1.homelab.example.com/knowledge-base/callback',
    postLogoutRedirectUri: 'https://apps.server1.homelab.example.com/knowledge-base/'
};

const intro = [
    'The browser loads `config.json` from the server that serves the app, before the app starts. The',
    'validating container reads the same file with the same schema when the pod starts, and an invalid file',
    'stops the pod there.',
    '',
    'Everyone who can open the app can read the file, so it never holds a secret.'
].join('\n');

describe('RuntimeConfigSchema', () => {
    it('is documented by CONFIGURATION.md', async () => {
        expect.assertions(1);

        await expect(ConfigDocs.render(RuntimeConfigSchema, { title: 'knowledge-base-ui', intro }))
            .toMatchFileSnapshot('../../CONFIGURATION.md');
    });

    it('accepts a minimal config and defaults basePath', () => {
        const result = RuntimeConfigSchema.parse({ apiBaseURL: 'https://api.server.home/kb', auth });

        expect(result).toEqual({ apiBaseURL: 'https://api.server.home/kb', basePath: '/', auth });
    });

    it('strips trailing slashes from apiBaseURL so paths do not double up', () => {
        const result = RuntimeConfigSchema.parse({ apiBaseURL: 'https://api.server.home/kb///', auth });

        expect(result.apiBaseURL).toBe('https://api.server.home/kb');
    });

    it('keeps an explicit basePath', () => {
        const result = RuntimeConfigSchema.parse({ apiBaseURL: 'https://api.server.home/kb', basePath: '/knowledge-base', auth });

        expect(result.basePath).toBe('/knowledge-base');
    });

    it.each([
        ['absent', {}],
        ['empty', { apiBaseURL: '', auth }],
        ['scheme-less', { apiBaseURL: 'localhost:4003', auth }],
        ['a non-http scheme', { apiBaseURL: 'ftp://api.server.home', auth }]
    ])('rejects apiBaseURL %s', (_name, input) => {
        expect(RuntimeConfigSchema.safeParse(input).success).toBe(false);
    });

    it('rejects a basePath that is not absolute', () => {
        const result = RuntimeConfigSchema.safeParse({ apiBaseURL: 'https://api.server.home/kb', basePath: 'kb', auth });

        expect(result.success).toBe(false);
    });

    it('accepts the unauthenticated mode', () => {
        const parsed = RuntimeConfigSchema.parse({ apiBaseURL: 'http://localhost:4003', auth: { type: 'unauthenticated' } });

        expect(parsed.auth).toEqual({ type: 'unauthenticated' });
    });

    it('accepts sign-in with an API key', () => {
        const parsed = RuntimeConfigSchema.parse({ apiBaseURL: 'http://localhost:4003', auth: { type: 'local-api-key' } });

        expect(parsed.auth).toEqual({ type: 'local-api-key' });
    });

    it('rejects a config without the auth block', () => {
        expect(RuntimeConfigSchema.safeParse({ apiBaseURL: 'http://localhost:4003' }).success).toBe(false);
    });
});
