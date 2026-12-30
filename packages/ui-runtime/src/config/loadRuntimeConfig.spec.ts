import { afterEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { loadRuntimeConfig } from './loadRuntimeConfig.js';
import { RuntimeConfigError } from './errors.js';
import { absolutePath, httpUrl } from './schema-helpers.js';

const schema = z.object({
    apiBaseURL: httpUrl(),
    basePath: absolutePath().default('/')
});

const mockFetch = (impl: () => Promise<Response> | Response) => {
    vi.stubGlobal('fetch', vi.fn(impl));
};

const textResponse = (body: string, status = 200): Response => new Response(body, { status });

const jsonResponse = (body: unknown, status = 200): Response => textResponse(JSON.stringify(body), status);

const errorOf = async (promise: Promise<unknown>): Promise<unknown> => promise.catch((error: unknown) => error);

afterEach(() => {
    vi.unstubAllGlobals();
    document.head.querySelector('base')?.remove();
});

describe('loadRuntimeConfig', () => {
    it('returns the parsed config', async () => {
        mockFetch(() => jsonResponse({ apiBaseURL: 'https://api.test/iot' }));

        await expect(loadRuntimeConfig({ schema, url: '/config.json' }))
            .resolves.toEqual({ apiBaseURL: 'https://api.test/iot', basePath: '/' });
    });

    it('resolves the URL against <base href> when present', async () => {
        const base = document.createElement('base');
        base.href = 'http://localhost/qr-manager/';
        document.head.append(base);
        mockFetch(() => jsonResponse({ apiBaseURL: 'https://api.test' }));

        await loadRuntimeConfig({ schema });

        expect(fetch).toHaveBeenCalledWith('http://localhost/qr-manager/config.json', { cache: 'no-store' });
    });

    it('falls back to the origin root when there is no <base>', async () => {
        mockFetch(() => jsonResponse({ apiBaseURL: 'https://api.test' }));

        await loadRuntimeConfig({ schema });

        expect(fetch).toHaveBeenCalledWith(`${window.location.origin}/config.json`, { cache: 'no-store' });
    });

    it('reports not-found for a non-2xx response', async () => {
        mockFetch(() => jsonResponse({}, 404));

        await expect(loadRuntimeConfig({ schema, url: '/config.json' }))
            .rejects.toMatchObject({ reason: 'not-found' });
    });

    it('reports web-page when the body is HTML (SPA fallback)', async () => {
        mockFetch(() => textResponse('\n<!doctype html><html></html>'));

        const error = await errorOf(loadRuntimeConfig({ schema, url: '/config.json' }));

        expect(error).toBeInstanceOf(RuntimeConfigError);
        expect(error).toMatchObject({
            reason: 'web-page',
            message: '/config.json answered with a web page, not with the runtime config.'
        });
    });

    it.each([
        ['cut off', '{ "apiBaseURL": "https://api.te'],
        ['empty', '']
    ])('reports not-json when the file is %s', async (_, body) => {
        mockFetch(() => textResponse(body));

        const error = await errorOf(loadRuntimeConfig({ schema, url: '/config.json' }));

        expect(error).toMatchObject({
            reason: 'not-json',
            message: 'Runtime config at /config.json is not valid JSON.'
        });
    });

    it('reports network when the connection ends before the body has arrived', async () => {
        const response = jsonResponse({});
        vi.spyOn(response, 'text').mockRejectedValue(new TypeError('network error'));
        mockFetch(() => response);

        await expect(loadRuntimeConfig({ schema, url: '/config.json' }))
            .rejects.toMatchObject({ reason: 'network' });
    });

    it('reports network when the request never completes', async () => {
        mockFetch(() => Promise.reject(new Error('connection refused')));

        await expect(loadRuntimeConfig({ schema, url: '/config.json' }))
            .rejects.toMatchObject({ reason: 'network' });
    });

    it('reports invalid, naming the offending path, when the schema rejects', async () => {
        mockFetch(() => jsonResponse({ apiBaseURL: 'localhost:4002' }));

        const error = await loadRuntimeConfig({ schema, url: '/config.json' }).catch((e: unknown) => e);

        expect((error as RuntimeConfigError).reason).toBe('invalid');
        expect((error as RuntimeConfigError).message).toContain('apiBaseURL');
    });

    it('reports invalid, without a config value, when the schema throws', async () => {
        mockFetch(() => jsonResponse({ apiBaseURL: 'planted-value' }));
        const throwing = z.object({
            apiBaseURL: z.string().transform((value): string => {
                throw new Error(`cannot use ${value}`);
            })
        });

        const error = await errorOf(loadRuntimeConfig({ schema: throwing, url: '/config.json' }));

        expect(error).toBeInstanceOf(RuntimeConfigError);
        expect((error as RuntimeConfigError).reason).toBe('invalid');
        expect((error as RuntimeConfigError).message).not.toContain('planted-value');
    });

    it('rejects a scheme-less URL — plain z.url() would accept it', async () => {
        mockFetch(() => jsonResponse({ apiBaseURL: 'localhost:4002' }));

        await expect(loadRuntimeConfig({ schema, url: '/config.json' }))
            .rejects.toMatchObject({ reason: 'invalid' });
    });

    it('rejects an empty required value — the empty-substitution case', async () => {
        mockFetch(() => jsonResponse({ apiBaseURL: '' }));

        await expect(loadRuntimeConfig({ schema, url: '/config.json' }))
            .rejects.toMatchObject({ reason: 'invalid' });
    });
});
