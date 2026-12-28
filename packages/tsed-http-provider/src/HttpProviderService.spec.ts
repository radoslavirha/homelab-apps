import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import AxiosMockAdapter from 'axios-mock-adapter';
import type { AxiosInstance } from 'axios';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PlatformTest } from '@tsed/platform-http/testing';
import { AuthStrategy } from '@radoslavirha/http-provider';
import { HttpProviderService } from './HttpProviderService.js';

const MockAdapter = AxiosMockAdapter as unknown as new (
    instance: AxiosInstance,
    options?: Record<string, unknown>
) => AxiosMockAdapter;

enum ApiKey {
    Example = 'example'
}

/** Shape of a Ts.ED exception as these tests assert on it. */
interface CapturedError {
    status: number;
    message: string;
}

async function captureError(promise: Promise<unknown>): Promise<CapturedError> {
    let captured: unknown;

    try {
        await promise;
    } catch (error) {
        captured = error;
    }

    if (captured === undefined) {
        throw new Error('Expected the request to reject, but it resolved.');
    }

    return captured as CapturedError;
}

describe('HttpProviderService', () => {
    it('is constructible with no arguments so Ts.ED can register the token', () => {
        expect(() => new HttpProviderService()).not.toThrow();
    });

    describe('resolved through DI without an override', () => {
        beforeEach(PlatformTest.create);
        afterEach(PlatformTest.reset);

        // The constructor parameter is emitted as `Object` in `design:paramtypes`; without
        // `@Opts`, resolution fails with "Given token is undefined".
        it('has no external APIs configured', () => {
            const service = PlatformTest.get<HttpProviderService<ApiKey>>(HttpProviderService);

            expect(service).toBeInstanceOf(HttpProviderService);
            expect(() => service.get(ApiKey.Example)).toThrow(/not configured/);
        });
    });

    it('throws for a key that is not configured', () => {
        const service = new HttpProviderService<ApiKey>({});

        expect(() => service.get(ApiKey.Example)).toThrow(/not configured/);
    });

    it('returns a working client for a configured key', async () => {
        const service = new HttpProviderService<ApiKey>({
            [ApiKey.Example]: { baseURL: 'http://example.test' }
        });
        const client = service.get(ApiKey.Example);
        const mock = new MockAdapter(client.raw as AxiosInstance);
        mock.onGet('/ping').reply(200, { pong: true });

        await expect(client.get('/ping')).resolves.toEqual({ pong: true });
        mock.restore();
    });

    it('names no degraded API before the first call', () => {
        const service = new HttpProviderService<ApiKey>({
            [ApiKey.Example]: { baseURL: 'http://example.test', resilience: { circuitBreaker: {} } }
        });

        expect(service.degraded()).toEqual([]);
    });

    it('names an API whose circuit is open', async () => {
        expect.assertions(2);
        const service = new HttpProviderService<ApiKey>({
            [ApiKey.Example]: { baseURL: 'http://example.test', resilience: { circuitBreaker: { minimumCalls: 1 } } }
        });
        const client = service.get(ApiKey.Example);
        const mock = new MockAdapter(client.raw as AxiosInstance);
        mock.onGet('/ping').reply(503);

        await expect(client.get('/ping')).rejects.toThrow();
        expect(service.degraded()).toEqual([ApiKey.Example]);
        mock.restore();
    });

    it('caches the client per key', () => {
        const service = new HttpProviderService<ApiKey>({
            [ApiKey.Example]: { baseURL: 'http://example.test' }
        });

        expect(service.get(ApiKey.Example)).toBe(service.get(ApiKey.Example));
    });

    it('logs through the injected Logger without it being passed in', async () => {
        const info = vi.fn();
        const service = new HttpProviderService<ApiKey>({
            [ApiKey.Example]: { baseURL: 'http://example.test' }
        });
        // `@Inject(Logger)` installs a getter that resolves from the container,
        // so stub it the same way rather than assigning.
        Object.defineProperty(service, 'logger', {
            get: () => ({ child: () => ({ info, error: vi.fn() }) })
        });

        const client = service.get(ApiKey.Example);
        const mock = new MockAdapter(client.raw as AxiosInstance);
        mock.onGet('/ping').reply(200, { pong: true });

        await client.get('/ping');

        expect(info).toHaveBeenCalledWith('Upstream HTTP request completed', expect.objectContaining({
            provider: ApiKey.Example,
            status: 200
        }));
        mock.restore();
    });

    describe('composed interceptor chain', () => {
        // With resilience the adapter gets a copy of the request config, so both paths are covered.
        it.each([
            { name: 'without resilience', resilience: undefined },
            { name: 'with a circuit breaker', resilience: { circuitBreaker: {} } }
        ])('logs a failed request once $name', async ({ resilience }) => {
            expect.assertions(1);
            const service = new HttpProviderService<ApiKey>({
                [ApiKey.Example]: { baseURL: 'http://example.test', ...(resilience && { resilience }) }
            });
            const error = vi.fn();
            Object.defineProperty(service, 'logger', { get: () => ({ child: () => ({ info: vi.fn(), error }) }) });
            const client = service.get(ApiKey.Example);
            const mock = new MockAdapter(client.raw as AxiosInstance);
            mock.onGet('/data').reply(503);

            await captureError(client.get('/data'));

            expect(error.mock.calls).toEqual([
                ['Upstream HTTP request failed', expect.objectContaining({ method: 'GET', url: 'http://example.test/data', status: 503 })]
            ]);
            mock.restore();
        });

        it.each([
            { name: 'without resilience', resilience: undefined },
            { name: 'with a circuit breaker', resilience: { circuitBreaker: {} } }
        ])('logs a failed token exchange once, under the auth scope only, $name', async ({ resilience }) => {
            expect.assertions(2);
            const server = createServer((_req, res) => {
                res.statusCode = 503;
                res.end();
            });
            await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
            const tokenURL = `http://127.0.0.1:${(server.address() as AddressInfo).port}/token`;
            const lines: { scope: string; meta: Record<string, unknown> }[] = [];
            const service = new HttpProviderService<ApiKey>({
                [ApiKey.Example]: {
                    baseURL: 'http://example.test',
                    ...(resilience && { resilience }),
                    auth: {
                        strategy: AuthStrategy.TokenExchange,
                        request: { method: 'POST', url: tokenURL, body: { grant_type: 'client_credentials' } },
                        tokenExtractor: 'access_token',
                        transport: { headers: [{ name: 'Authorization', credential: 'value', prefix: 'Bearer ' }] }
                    }
                }
            });
            Object.defineProperty(service, 'logger', {
                get: () => ({
                    child: (scope: string) => ({
                        info: vi.fn(),
                        error: (_message: string, meta: Record<string, unknown>) => lines.push({ scope, meta })
                    })
                })
            });

            await captureError(service.get(ApiKey.Example).get('/data'));
            await new Promise((resolve) => server.close(resolve));

            expect(lines.map((line) => line.scope)).toEqual(['HTTP_CLIENT:example:auth']);
            expect(lines.filter((line) => line.scope === 'HTTP_CLIENT:example' && line.meta['url'] === tokenURL)).toEqual([]);
        });

        it('translates a persistent failure into a Ts.ED exception', async () => {
            expect.assertions(2);
            const service = new HttpProviderService<ApiKey>({
                [ApiKey.Example]: { baseURL: 'http://example.test' }
            });
            const client = service.get(ApiKey.Example);
            const mock = new MockAdapter(client.raw as AxiosInstance);
            mock.onGet('/boom').reply(503);

            const error = await captureError(client.get('/boom'));

            expect(error.status).toBe(502);
            expect(error.message).toContain(ApiKey.Example);
            mock.restore();
        });

        it('leaves the 401 auth retry working underneath the translation', async () => {
            expect.assertions(2);
            const service = new HttpProviderService<ApiKey>({
                [ApiKey.Example]: {
                    baseURL: 'http://example.test',
                    auth: {
                        strategy: AuthStrategy.None,
                        transport: { headers: [{ name: 'X-Api-Key', value: 'static' }] }
                    }
                }
            });
            const client = service.get(ApiKey.Example);
            const mock = new MockAdapter(client.raw as AxiosInstance);
            mock.onGet('/data').replyOnce(401).onGet('/data').replyOnce(200, { ok: true });

            // Translation is registered after the auth handler, so the 401 still
            // reaches the retry rather than being converted first.
            await expect(client.get('/data')).resolves.toEqual({ ok: true });
            expect(mock.history['get']).toHaveLength(2);
            mock.restore();
        });

        it('attaches translation once even across repeated get() calls', async () => {
            expect.assertions(1);
            const service = new HttpProviderService<ApiKey>({
                [ApiKey.Example]: { baseURL: 'http://example.test' }
            });
            service.get(ApiKey.Example);
            const client = service.get(ApiKey.Example);
            const mock = new MockAdapter(client.raw as AxiosInstance);
            mock.onGet('/boom').reply(500);

            const error = await captureError(client.get('/boom'));

            // A second attachment would wrap the already-translated exception.
            expect(error.status).toBe(502);
            mock.restore();
        });

        it('does not translate a failed 401 auth replay a second time', async () => {
            const service = new HttpProviderService<ApiKey>({
                [ApiKey.Example]: {
                    baseURL: 'http://example.test',
                    auth: {
                        strategy: AuthStrategy.None,
                        transport: { headers: [{ name: 'X-Api-Key', value: 'static' }] }
                    }
                }
            });
            const client = service.get(ApiKey.Example);
            const mock = new MockAdapter(client.raw as AxiosInstance);
            mock.onGet('/data').reply(401);

            const error = (await client.get('/data').catch((e: unknown) => e)) as CapturedError & {
                origin?: { response?: { status?: number } };
            };

            expect(error.message).toMatch(/^External API example responded with 401\./);
            expect(error.message).not.toContain('could not be reached');
            expect(error.origin?.response?.status).toBe(401);
            mock.restore();
        });

        it('logs which request timed out when the resilience timeout fires', async () => {
            expect.assertions(2);
            const error = vi.fn();
            const service = new HttpProviderService<ApiKey>({
                [ApiKey.Example]: {
                    baseURL: 'http://example.test',
                    resilience: { timeout: { ms: 20 } }
                }
            });
            Object.defineProperty(service, 'logger', {
                get: () => ({ child: () => ({ info: vi.fn(), error }) })
            });
            const client = service.get(ApiKey.Example);
            const mock = new MockAdapter(client.raw as AxiosInstance);
            mock.onGet('/slow').reply(() => new Promise(() => undefined));

            const failure = await captureError(client.get('/slow'));

            expect(failure.status).toBe(504);
            expect(error).toHaveBeenCalledWith('Upstream HTTP request failed', expect.objectContaining({
                method: 'GET',
                url: 'http://example.test/slow',
                duration: expect.any(Number)
            }));
            mock.restore();
        });

        it('logs which request was refused when the circuit is open', async () => {
            expect.assertions(2);
            const error = vi.fn();
            const service = new HttpProviderService<ApiKey>({
                [ApiKey.Example]: {
                    baseURL: 'http://example.test',
                    resilience: { circuitBreaker: { minimumThroughput: 1 } }
                }
            });
            Object.defineProperty(service, 'logger', {
                get: () => ({ child: () => ({ info: vi.fn(), error }) })
            });
            const client = service.get(ApiKey.Example);
            const mock = new MockAdapter(client.raw as AxiosInstance);
            mock.onGet('/boom').reply(503);

            let failure = await captureError(client.get('/boom'));
            for (let attempt = 0; failure.status !== 503 && attempt < 10; attempt += 1) {
                failure = await captureError(client.get('/boom'));
            }

            expect(failure.status).toBe(503);
            expect(error).toHaveBeenLastCalledWith('Upstream HTTP request failed', expect.objectContaining({
                method: 'GET',
                url: 'http://example.test/boom'
            }));
            mock.restore();
        });
    });
});
