import axios, { type AxiosAdapter, type AxiosInstance } from 'axios';
import AxiosMockAdapter from 'axios-mock-adapter';
import { readFile } from 'node:fs/promises';
import { createServer, type IncomingHttpHeaders, type RequestListener, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isTaskCancelledError } from '@radoslavirha/resilience';
import { AuthStrategy } from './schemas/auth.schema.js';
import { createProvidersSchema } from './schemas/providers.schema.js';
import { HttpProviderFactory } from './HttpProviderFactory.js';

vi.mock('node:fs/promises');

// AxiosMockAdapter types differ between CJS and ESM axios resolution — cast needed
 
const MockAdapter = AxiosMockAdapter as unknown as new (instance: AxiosInstance, options?: Record<string, unknown>) => AxiosMockAdapter;

/**
 * The transport behind a client. Tests mock at this level; application code
 * should never need it.
 */
const transport = (client: { raw: unknown }): AxiosInstance => client.raw as AxiosInstance;

describe('HttpProviderFactory', () => {
    it('throws when key is not configured', () => {
        const factory = new HttpProviderFactory<'unknown'>({});
        expect(() => factory.get('unknown')).toThrow('HTTP provider "unknown" is not configured');
    });

    it('returns an AxiosInstance', () => {
        const factory = new HttpProviderFactory({
            'test-api': { baseURL: 'http://localhost:4000' }
        });
        const instance = factory.get('test-api');
        expect(typeof instance.get).toBe('function');
        expect(typeof instance.post).toBe('function');
    });

    it('caches the same instance on repeated get()', () => {
        const factory = new HttpProviderFactory({
            'test-api': { baseURL: 'http://localhost:4000' }
        });
        const a = factory.get('test-api');
        const b = factory.get('test-api');
        expect(a).toBe(b);
    });

    it('sets baseURL on the axios instance', async () => {
        const factory = new HttpProviderFactory({
            'my-api': { baseURL: 'http://my-api.example.com' }
        });
        const instance = factory.get('my-api');
        expect(instance.baseURL).toBe('http://my-api.example.com');
    });

    it('repeats the key of a list parameter', async () => {
        expect.assertions(1);
        const client = new HttpProviderFactory({
            'my-api': { baseURL: 'http://my-api.example.com' }
        }).get('my-api');
        const mock = new MockAdapter(transport(client));
        mock.onGet('/things').reply(200, {});

        await client.get('/things', { params: { id: ['a', 'b'], page: 2 } });

        expect(transport(client).getUri(mock.history['get']?.[0])).toBe('http://my-api.example.com/things?id=a&id=b&page=2');
        mock.restore();
    });

    describe('degraded()', () => {
        // Opens on the first failure, and lets a trial call through right away.
        const resilience = { circuitBreaker: { minimumCalls: 1, halfOpenAfterMs: 0 } };
        const tokenExchange = {
            strategy: AuthStrategy.TokenExchange as const,
            request: { method: 'POST' as const, url: 'https://auth.example.com/token' },
            tokenExtractor: [{ field: 'access_token', as: 'value' }],
            expiresIn: 'expires_in',
            transport: { headers: [{ name: 'Authorization', credential: 'value', prefix: 'Bearer ' }] }
        };

        /** A factory with one provider behind a token endpoint, and the transports of both. */
        const withTokenEndpoint = () => {
            const created: AxiosInstance[] = [];
            const factory = new HttpProviderFactory({
                'test-api': { baseURL: 'http://localhost:4000', resilience, auth: tokenExchange }
            }, { onInstanceCreated: (instance) => created.push(instance) });
            const client = factory.get('test-api');

            return { factory, client, api: new MockAdapter(created[0]!), auth: new MockAdapter(created[1]!) };
        };

        it('is empty before any client is built', () => {
            const factory = new HttpProviderFactory({
                'test-api': { baseURL: 'http://localhost:4000', resilience }
            });

            expect(factory.degraded()).toEqual([]);
        });

        it('is empty for a provider that was built but never called', () => {
            const factory = new HttpProviderFactory({
                'test-api': { baseURL: 'http://localhost:4000', resilience, auth: tokenExchange }
            });

            factory.get('test-api');

            expect(factory.degraded()).toEqual([]);
        });

        it('leaves out a failing provider without a circuit breaker', async () => {
            expect.assertions(3);
            const factory = new HttpProviderFactory({
                'no-breaker': { baseURL: 'http://localhost:4000', resilience: { timeout: { ms: 100 } } },
                'no-resilience': { baseURL: 'http://localhost:4000' }
            });

            for (const key of ['no-breaker', 'no-resilience'] as const) {
                const client = factory.get(key);
                new MockAdapter(transport(client)).onGet('/x').reply(503);

                await expect(client.get('/x')).rejects.toThrow();
            }

            expect(factory.degraded()).toEqual([]);
        });

        it('leaves out a provider that answers', async () => {
            expect.assertions(2);
            const { factory, client, api, auth } = withTokenEndpoint();
            auth.onPost().reply(200, { access_token: 't', expires_in: 3600 });
            api.onGet('/x').reply(200, 'ok');

            await expect(client.get('/x')).resolves.toBe('ok');
            expect(factory.degraded()).toEqual([]);
        });

        it('names the providers with an open circuit, sorted, and not the healthy one', async () => {
            expect.assertions(4);
            const entry = { baseURL: 'http://localhost:4000', resilience };
            const factory = new HttpProviderFactory({ 'b-api': entry, 'c-api': entry, 'a-api': entry });

            for (const [key, status] of [['b-api', 503], ['c-api', 200], ['a-api', 503]] as const) {
                const client = factory.get(key);
                new MockAdapter(transport(client)).onGet('/x').reply(status, 'ok');

                await expect(client.get('/x').then(() => 200, () => 503)).resolves.toBe(status);
            }

            expect(factory.degraded()).toEqual(['a-api', 'b-api']);
        });

        it('still names a provider while the trial call of a half-open circuit runs', async () => {
            expect.assertions(3);
            const factory = new HttpProviderFactory({ 'test-api': { baseURL: 'http://localhost:4000', resilience } });
            const client = factory.get('test-api');
            const mock = new MockAdapter(transport(client));
            let answer: ((reply: [number, string]) => void) | undefined;
            mock.onGet('/x').replyOnce(503).onGet('/x').reply(() => new Promise((resolve) => {
                answer = resolve;
            }));

            await expect(client.get('/x')).rejects.toThrow();
            const trial = client.get('/x');
            await vi.waitUntil(() => answer);
            expect(factory.degraded()).toEqual(['test-api']);

            answer!([200, 'ok']);
            await trial;
            expect(factory.degraded()).toEqual([]);
        });

        // The request itself is never sent, so the provider's own circuit stays closed.
        it('names a provider when only its token endpoint is down', async () => {
            expect.assertions(3);
            const { factory, client, api, auth } = withTokenEndpoint();
            auth.onPost().reply(503);

            await expect(client.get('/x')).rejects.toThrow();
            expect(api.history['get'] ?? []).toHaveLength(0);
            expect(factory.degraded()).toEqual(['test-api']);
        });

        it('names a provider once when both of its circuits are open', async () => {
            expect.assertions(4);
            const { factory, client, api, auth } = withTokenEndpoint();
            // The first token has expired on arrival, so the second call asks for another one.
            auth.onPost().replyOnce(200, { access_token: 't', expires_in: 0 }).onPost().reply(503);
            api.onGet('/x').reply(502);

            await expect(client.get('/x')).rejects.toThrow('502');
            await expect(client.get('/x')).rejects.toThrow('503');
            expect(auth.history['post']).toHaveLength(2);
            expect(factory.degraded()).toEqual(['test-api']);
        });
    });

    describe('static transport (no strategy)', () => {
        it('injects static header on every request', async () => {
            const factory = new HttpProviderFactory({
                'api': {
                    baseURL: 'http://api.example.com',
                    auth: {
                        transport: {
                            headers: [{ name: 'X-Api-Key', value: 'static-key' }]
                        }
                    }
                }
            });
            const instance = factory.get('api');
            const mock = new MockAdapter(transport(instance));
            mock.onGet('/test').reply(200, { ok: true });

            await instance.get('/test');
            expect(mock.history['get']?.[0]?.headers?.['X-Api-Key']).toBe('static-key');
            mock.restore();
        });

        it('injects static query param on every request', async () => {
            const factory = new HttpProviderFactory({
                'api': {
                    baseURL: 'http://api.example.com',
                    auth: {
                        transport: {
                            queryParams: [{ name: 'apiKey', value: 'abc123' }]
                        }
                    }
                }
            });
            const instance = factory.get('api');
            const mock = new MockAdapter(transport(instance));
            mock.onGet('/test').reply(200, {});

            await instance.get('/test');
            expect(mock.history['get']?.[0]?.params?.['apiKey']).toBe('abc123');
            mock.restore();
        });
    });

    describe('kubernetes-service-account strategy', () => {
        beforeEach(() => {
            vi.mocked(readFile).mockResolvedValue('k8s-token' as never);
        });

        afterEach(() => {
            vi.resetAllMocks();
        });

        it('injects Bearer token from mocked file read', async () => {
            const factory = new HttpProviderFactory({
                'svc': {
                    baseURL: 'http://svc.local',
                    auth: {
                        strategy: AuthStrategy.KubernetesServiceAccount,
                        tokenPath: '/run/secrets/token',
                        transport: {
                            headers: [{ name: 'Authorization', credential: 'value', prefix: 'Bearer ' }]
                        }
                    }
                }
            });
            const instance = factory.get('svc');
            const mock = new MockAdapter(transport(instance));
            mock.onGet('/health').reply(200, {});

            await instance.get('/health');
            expect(mock.history['get']?.[0]?.headers?.['Authorization']).toBe('Bearer k8s-token');
            mock.restore();
        });
    });

    describe('api-key strategy', () => {
        it('sends the key as a bearer token through the default transport', async () => {
            expect.assertions(1);
            const factory = new HttpProviderFactory({
                api: { baseURL: 'http://api.test', auth: { strategy: AuthStrategy.ApiKey, key: { source: 'value', value: 'the-key' } } }
            });
            const client = factory.get('api');
            const mock = new MockAdapter(transport(client));
            mock.onGet('/resource').reply(200, {});

            await client.get('/resource');

            expect(mock.history.get[0].headers?.['Authorization']).toBe('Bearer the-key');
        });
    });

    describe('401 retry behaviour', () => {
        afterEach(() => {
            vi.resetAllMocks();
        });

        it('retries request once after 401, re-acquiring credentials', async () => {
            vi.mocked(readFile)
                .mockResolvedValueOnce('old-token' as never)
                .mockResolvedValueOnce('new-token' as never);

            const factory = new HttpProviderFactory({
                'svc': {
                    baseURL: 'http://svc.local',
                    auth: {
                        strategy: AuthStrategy.KubernetesServiceAccount,
                        tokenPath: '/run/secrets/token',
                        transport: {
                            headers: [{ name: 'Authorization', credential: 'value', prefix: 'Bearer ' }]
                        }
                    }
                }
            });
            const instance = factory.get('svc');
            const mock = new MockAdapter(transport(instance));
            // First call returns 401, second returns 200
            mock.onGet('/data')
                .replyOnce(401)
                .onGet('/data')
                .replyOnce(200, { data: 'ok' });

            const response = await instance.get('/data');
            expect(response).toEqual({ data: 'ok' });
            // Second request should use new token
            expect(mock.history['get']?.[1]?.headers?.['Authorization']).toBe('Bearer new-token');
            mock.restore();
        });

        it('replays a 401 when resilience timeout is configured', async () => {
            const factory = new HttpProviderFactory({
                'svc': {
                    baseURL: 'http://svc.local',
                    auth: {
                        transport: {
                            headers: [{ name: 'X-Api-Key', value: 'static-key' }]
                        }
                    },
                    resilience: { timeout: { ms: 1000 } }
                }
            });
            const instance = factory.get('svc');
            const mock = new MockAdapter(transport(instance));
            mock.onGet('/data').replyOnce(401).onGet('/data').replyOnce(200, { data: 'ok' });

            await expect(instance.get('/data')).resolves.toEqual({ data: 'ok' });
            expect(mock.history['get']).toHaveLength(2);
            mock.restore();
        });

        it('replays a 401 for a request that opted out of retry', async () => {
            expect.assertions(2);
            const factory = new HttpProviderFactory({
                'svc': {
                    baseURL: 'http://svc.local',
                    auth: {
                        transport: {
                            headers: [{ name: 'X-Api-Key', value: 'static-key' }]
                        }
                    },
                    resilience: { retry: { count: 2, backoffMs: 0 } }
                }
            });
            const instance = factory.get('svc');
            const mock = new MockAdapter(transport(instance));
            // A 401 means nothing was written, so the credential refresh still replays the write.
            mock.onPut('/data').replyOnce(401).onPut('/data').replyOnce(200, { data: 'ok' });

            await expect(instance.put('/data', { a: 1 }, { retry: false })).resolves.toEqual({ data: 'ok' });
            expect(mock.history['put']).toHaveLength(2);
            mock.restore();
        });

        it('does not retry a second 401 (no infinite loop)', async () => {
            expect.assertions(2);
            vi.mocked(readFile).mockResolvedValue('token' as never);

            const factory = new HttpProviderFactory({
                'svc': {
                    baseURL: 'http://svc.local',
                    auth: {
                        strategy: AuthStrategy.KubernetesServiceAccount,
                        tokenPath: '/run/secrets/token',
                        transport: {
                            headers: [{ name: 'Authorization', credential: 'value', prefix: 'Bearer ' }]
                        }
                    }
                }
            });
            const instance = factory.get('svc');
            const mock = new MockAdapter(transport(instance));
            mock.onGet('/secure').reply(401);

            await expect(instance.get('/secure')).rejects.toThrow('401');
            expect(mock.history['get']).toHaveLength(2);
            mock.restore();
        });

        it('does not nest the resilience policy when the 401 retry replays the request', async () => {
            vi.mocked(readFile).mockResolvedValue('token' as never);

            const factory = new HttpProviderFactory({
                'svc': {
                    baseURL: 'http://svc.local',
                    auth: {
                        strategy: AuthStrategy.KubernetesServiceAccount,
                        tokenPath: '/run/secrets/token',
                        transport: {
                            headers: [{ name: 'Authorization', credential: 'value', prefix: 'Bearer ' }]
                        }
                    },
                    resilience: { retry: { count: 2, backoffMs: 0 } }
                }
            });
            const instance = factory.get('svc');

            // A hand-rolled adapter rather than axios-mock-adapter: the real
            // adapter reports the config it was handed (including `adapter`) on
            // the error, which is what lets a replay re-wrap its own wrapper.
            // axios-mock-adapter drops that field and would hide the nesting.
            let calls = 0;
            transport(instance).defaults.adapter = (async (config) => {
                calls++;
                const status = calls === 1 ? 401 : 500;
                throw Object.assign(new Error(`http ${status}`), {
                    isAxiosError: true,
                    config,
                    response: { status, data: {}, headers: {}, config }
                });
            }) as AxiosAdapter;

            await expect(instance.get('/secure')).rejects.toThrow();
            // 1 x 401, then the replay runs 1 initial + 2 retries. Nested
            // policies would square the retry count instead (3 x 3 + 1 = 10).
            expect(calls).toBe(4);
        });

        it('shares one token-exchange refresh when concurrent requests all get 401 for the same expired token', async () => {
            const created: AxiosInstance[] = [];
            const factory = new HttpProviderFactory({
                'svc': {
                    baseURL: 'http://svc.local',
                    auth: {
                        strategy: AuthStrategy.TokenExchange,
                        request: { method: 'POST', url: 'http://auth.local/token' },
                        tokenExtractor: 'access_token',
                        transport: { headers: [{ name: 'Authorization', credential: 'value', prefix: 'Bearer ' }] }
                    }
                }
            }, { onInstanceCreated: (instance) => created.push(instance) });
            const client = factory.get('svc');
            const authMock = new MockAdapter(created[1]!);
            const svcMock = new MockAdapter(transport(client));

            let tokenCalls = 0;
            authMock.onPost('http://auth.local/token').reply(async () => {
                tokenCalls++;
                await new Promise((resolve) => setTimeout(resolve, 10));
                return [200, { access_token: `t${tokenCalls}` }];
            });
            // t1 has expired upstream; any later token is accepted. The stale requests'
            // 401s come back a few ms apart, as they do from a real upstream.
            let staleReplies = 0;
            svcMock.onGet('/x').reply(async (config) => {
                if (config.headers?.['Authorization'] !== 'Bearer t1') {
                    return [200, 'ok'];
                }
                const delay = staleReplies++ * 3;
                await new Promise((resolve) => setTimeout(resolve, delay));
                return [401];
            });

            const results = await Promise.all(Array.from({ length: 5 }, () => client.get('/x')));

            expect(results).toEqual(['ok', 'ok', 'ok', 'ok', 'ok']);
            // 1 cold fetch + 1 shared refresh after the expiry.
            expect(tokenCalls).toBe(2);
        });

        it('does not replay the token-exchange request when the auth endpoint itself answers 401', async () => {
            expect.assertions(3);
            const created: AxiosInstance[] = [];
            const factory = new HttpProviderFactory({
                'svc': {
                    baseURL: 'http://svc.local',
                    auth: {
                        strategy: AuthStrategy.TokenExchange,
                        request: { method: 'POST', url: 'http://auth.local/token' },
                        tokenExtractor: 'access_token',
                        transport: { headers: [{ name: 'Authorization', credential: 'value', prefix: 'Bearer ' }] }
                    }
                }
            }, { onInstanceCreated: (instance) => created.push(instance) });
            const client = factory.get('svc');
            const authMock = new MockAdapter(created[1]!);
            const svcMock = new MockAdapter(transport(client));
            svcMock.onGet('/x').reply(200, 'ok');

            // Rejected client credentials: the token endpoint answers 401. The cap only
            // stops the loop this test would otherwise never leave.
            let tokenCalls = 0;
            authMock.onPost('http://auth.local/token').reply(() => {
                tokenCalls++;
                return tokenCalls < 20 ? [401] : [500];
            });

            const error = await client.get('/x').catch((e: unknown) => e) as { response?: { status?: number } };

            expect(tokenCalls).toBe(1);
            expect(error.response?.status).toBe(401);
            expect(svcMock.history['get']).toHaveLength(0);
        });
    });

    describe('token-exchange blank credential', () => {
        it('re-fetches credentials after a blank token made the previous request throw', async () => {
            const created: AxiosInstance[] = [];
            const factory = new HttpProviderFactory({
                'svc': {
                    baseURL: 'http://svc.local',
                    auth: {
                        strategy: AuthStrategy.TokenExchange,
                        request: { method: 'POST', url: 'http://auth.local/token' },
                        tokenExtractor: 'access_token',
                        transport: { headers: [{ name: 'Authorization', credential: 'value', prefix: 'Bearer ' }] }
                    }
                }
            }, { onInstanceCreated: (instance) => created.push(instance) });
            const client = factory.get('svc');
            const authMock = new MockAdapter(created[1]!);
            const svcMock = new MockAdapter(transport(client));
            authMock.onPost('http://auth.local/token')
                .replyOnce(200, { access_token: '' })
                .onPost('http://auth.local/token')
                .reply(200, { access_token: 'good' });
            svcMock.onGet('/x').reply(200, 'ok');

            await expect(client.get('/x')).rejects.toThrow('needs credential');
            await expect(client.get('/x')).resolves.toBe('ok');
            expect(svcMock.history['get']?.[0]?.headers?.['Authorization']).toBe('Bearer good');
        });
    });

    describe('strategy selection', () => {
        it('creates a TokenExchangeStrategy for token-exchange config', () => {
            const factory = new HttpProviderFactory({
                'api': {
                    baseURL: 'http://api.example.com',
                    auth: {
                        strategy: AuthStrategy.TokenExchange,
                        request: { method: 'POST', url: 'https://auth.example.com/token' },
                        tokenExtractor: [{ field: 'access_token', as: 'value' }],
                        transport: { headers: [{ name: 'Authorization', credential: 'value', prefix: 'Bearer ' }] }
                    }
                }
            });
            const instance = factory.get('api');
            expect(typeof instance.get).toBe('function');
        });

        it('creates a JwtSelfSignedStrategy for jwt-self-signed config', () => {
            const factory = new HttpProviderFactory({
                'api': {
                    baseURL: 'http://api.example.com',
                    auth: {
                        strategy: AuthStrategy.JwtSelfSigned,
                        key: { source: 'value', value: 'secret' },
                        algorithm: 'HS256',
                        claims: { exp: 3600 },
                        transport: { headers: [{ name: 'Authorization', credential: 'value', prefix: 'Bearer ' }] }
                    }
                }
            });
            const instance = factory.get('api');
            expect(typeof instance.get).toBe('function');
        });

        it('does not attach interceptor when auth has no transport property', () => {
            const factory = new HttpProviderFactory({
                'api': {
                    baseURL: 'http://api.example.com',
                    // strategy: None with no transport key at runtime
                    auth: { strategy: AuthStrategy.None } as { strategy: typeof AuthStrategy.None }
                }
            });
            const instance = factory.get('api');
            expect(typeof instance.get).toBe('function');
        });
    });

    describe('status-code retry (via resilience)', () => {
        it('does not retry when resilience is not configured', async () => {
            const factory = new HttpProviderFactory({
                'api': {
                    baseURL: 'http://api.example.com'
                }
            });
            const instance = factory.get('api');
            const mock = new MockAdapter(transport(instance));
            mock.onGet('/no-resilience').reply(500);

            await expect(instance.get('/no-resilience')).rejects.toThrow();
            expect(mock.history['get']).toHaveLength(1);
            mock.restore();
        });

        it('does not retry when retry count is 0', async () => {
            const factory = new HttpProviderFactory({
                'api': {
                    baseURL: 'http://api.example.com',
                    resilience: { retry: { count: 0, backoffMs: 0 } }
                }
            });
            const instance = factory.get('api');
            const mock = new MockAdapter(transport(instance));
            mock.onGet('/retry-disabled').reply(500);

            await expect(instance.get('/retry-disabled')).rejects.toThrow();
            expect(mock.history['get']).toHaveLength(1);
            mock.restore();
        });

        it('retries on a retriable status code then succeeds', async () => {
            const factory = new HttpProviderFactory({
                'api': {
                    baseURL: 'http://api.example.com',
                    resilience: { retry: { count: 1, backoffMs: 0 } }
                }
            });
            const instance = factory.get('api');
            const mock = new MockAdapter(transport(instance));
            mock.onGet('/retry-test').replyOnce(500).onGet('/retry-test').replyOnce(200, { ok: true });

            const response = await instance.get('/retry-test');
            expect(response).toBeDefined();
            expect(mock.history['get']).toHaveLength(2); // initial + 1 retry
            mock.restore();
        });

        it('does not retry a status code outside the default retriable set', async () => {
            const factory = new HttpProviderFactory({
                'api': {
                    baseURL: 'http://api.example.com',
                    resilience: { retry: { count: 3, backoffMs: 0 } }
                }
            });
            const instance = factory.get('api');
            const mock = new MockAdapter(transport(instance));
            mock.onGet('/no-retry').reply(404);

            await expect(instance.get('/no-retry')).rejects.toThrow();
            expect(mock.history['get']).toHaveLength(1); // not retried
            mock.restore();
        });

        it('retries a status code added via retriableStatusCodes', async () => {
            const factory = new HttpProviderFactory({
                'api': {
                    baseURL: 'http://api.example.com',
                    resilience: { retry: { count: 1, backoffMs: 0 } },
                    retriableStatusCodes: [429]
                }
            });
            const instance = factory.get('api');
            const mock = new MockAdapter(transport(instance));
            mock.onGet('/throttled').replyOnce(429).onGet('/throttled').replyOnce(200, { ok: true });

            const response = await instance.get('/throttled');
            expect(response).toBeDefined();
            expect(mock.history['get']).toHaveLength(2); // initial + 1 retry
            mock.restore();
        });

        it('stops retrying a default status once retriableStatusCodes overrides it', async () => {
            const factory = new HttpProviderFactory({
                'api': {
                    baseURL: 'http://api.example.com',
                    resilience: { retry: { count: 3, backoffMs: 0 } },
                    retriableStatusCodes: [429]
                }
            });
            const instance = factory.get('api');
            const mock = new MockAdapter(transport(instance));
            mock.onGet('/server-error').reply(503);

            await expect(instance.get('/server-error')).rejects.toThrow();
            expect(mock.history['get']).toHaveLength(1); // 503 is no longer retriable
            mock.restore();
        });

        it('retries a network error (no response) then succeeds', async () => {
            const factory = new HttpProviderFactory({
                'api': {
                    baseURL: 'http://api.example.com',
                    resilience: { retry: { count: 1, backoffMs: 0 } }
                }
            });
            const instance = factory.get('api');
            const mock = new MockAdapter(transport(instance));
            mock.onGet('/net').networkErrorOnce().onGet('/net').replyOnce(200, { ok: true });

            const response = await instance.get('/net');
            expect(response).toBeDefined();
            expect(mock.history['get']).toHaveLength(2);
            mock.restore();
        });

        it('does not retry a non-axios error thrown by the adapter', async () => {
            const factory = new HttpProviderFactory({
                'api': {
                    baseURL: 'http://api.example.com',
                    resilience: { retry: { count: 3, backoffMs: 0 } }
                }
            });
            const instance = factory.get('api');
            const mock = new MockAdapter(transport(instance));
            mock.onGet('/throw').reply(() => {
                throw new Error('not-an-axios-error');
            });

            await expect(instance.get('/throw')).rejects.toThrow('not-an-axios-error');
            expect(mock.history['get']).toHaveLength(1); // shouldHandle returned false → not retried
            mock.restore();
        });

        it('retries a response whose connection is reset before the body is complete', async () => {
            expect.assertions(2);
            let calls = 0;
            const server = createServer((_request, response) => {
                calls += 1;
                response.writeHead(200, { 'Content-Type': 'application/json', 'Content-Length': '11' });
                if (calls === 1) {
                    response.write('{"ok"', () => setTimeout(() => response.destroy(), 20));
                    return;
                }
                response.end('{"ok":true}');
            });
            await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));

            try {
                const factory = new HttpProviderFactory({
                    'my-api': {
                        baseURL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
                        resilience: { timeout: { ms: 5000 }, retry: { count: 2, backoffMs: 0 }, circuitBreaker: {} }
                    }
                });

                await expect(factory.get('my-api').get('/data')).resolves.toEqual({ ok: true });
                expect(calls).toBe(2);
            } finally {
                server.close();
            }
        });
    });

    describe('retry by method and per call', () => {
        const retrying = (): HttpProviderFactory<'api'> => new HttpProviderFactory({
            'api': {
                baseURL: 'http://api.example.com',
                resilience: { retry: { count: 1, backoffMs: 0 } }
            }
        });

        it.each([
            ['post', 'onPost'],
            ['patch', 'onPatch']
        ] as const)('does not retry a %s by default: it may have written before it failed', async (verb, onVerb) => {
            expect.assertions(2);
            const instance = retrying().get('api');
            const mock = new MockAdapter(transport(instance));
            mock[onVerb]('/write').replyOnce(502).onAny('/write').reply(200);

            await expect(instance[verb]('/write', { a: 1 })).rejects.toThrow();
            expect(mock.history[verb]).toHaveLength(1);
            mock.restore();
        });

        it.each([
            ['PUT', 'put', 'onPut'],
            ['DELETE', 'delete', 'onDelete']
        ] as const)('retries an idempotent %s by default', async (method, verb, onVerb) => {
            expect.assertions(2);
            const instance = retrying().get('api');
            const mock = new MockAdapter(transport(instance));
            mock[onVerb]('/thing').replyOnce(502).onAny('/thing').reply(200, { ok: true });

            await expect(instance.request({ method, url: '/thing' })).resolves.toEqual({ ok: true });
            expect(mock.history[verb]).toHaveLength(2);
            mock.restore();
        });

        it('does not retry a request that opts out, whatever its method', async () => {
            expect.assertions(2);
            const instance = retrying().get('api');
            const mock = new MockAdapter(transport(instance));
            mock.onPut('/conditional').replyOnce(502).onPut('/conditional').reply(200);

            await expect(instance.put('/conditional', { version: 'v1' }, { retry: false })).rejects.toThrow();
            expect(mock.history['put']).toHaveLength(1);
            mock.restore();
        });

        it('retries a POST that opts in', async () => {
            expect.assertions(2);
            const instance = retrying().get('api');
            const mock = new MockAdapter(transport(instance));
            mock.onPost('/embed').replyOnce(503).onPost('/embed').reply(200, { ok: true });

            await expect(instance.post('/embed', { input: 'x' }, { retry: true })).resolves.toEqual({ ok: true });
            expect(mock.history['post']).toHaveLength(2);
            mock.restore();
        });

        it('counts a request that did not retry toward the circuit breaker', async () => {
            expect.assertions(2);
            const factory = new HttpProviderFactory({
                'api': {
                    baseURL: 'http://api.example.com',
                    resilience: {
                        retry: { count: 1, backoffMs: 0 },
                        circuitBreaker: { minimumThroughput: 1, samplingDurationMs: 1000, threshold: 0.5 }
                    }
                }
            });
            const instance = factory.get('api');
            const mock = new MockAdapter(transport(instance));
            mock.onPost('/write').reply(502);

            await expect(instance.post('/write', {})).rejects.toThrow();
            expect(factory.degraded()).toEqual(['api']);
            mock.restore();
        });

        it('retries the token-exchange request, a POST that only mints a token', async () => {
            expect.assertions(2);
            const created: AxiosInstance[] = [];
            const factory = new HttpProviderFactory({
                'svc': {
                    baseURL: 'http://svc.local',
                    auth: {
                        strategy: AuthStrategy.TokenExchange,
                        request: { method: 'POST', url: 'http://auth.local/token' },
                        tokenExtractor: 'access_token',
                        transport: { headers: [{ name: 'Authorization', credential: 'value', prefix: 'Bearer ' }] }
                    },
                    resilience: { retry: { count: 1, backoffMs: 0 } }
                }
            }, { onInstanceCreated: (instance) => created.push(instance) });
            const client = factory.get('svc');
            const authMock = new MockAdapter(created[1]!);
            const svcMock = new MockAdapter(transport(client));
            authMock.onPost('http://auth.local/token').replyOnce(503).onPost('http://auth.local/token').reply(200, { access_token: 't' });
            svcMock.onGet('/x').reply(200, 'ok');

            await expect(client.get('/x')).resolves.toBe('ok');
            expect(authMock.history['post']).toHaveLength(2);
        });
    });

    describe('resilience policy', () => {
        it('times out a hung request and rejects with a cancellation error', async () => {
            const factory = new HttpProviderFactory({
                'api': {
                    baseURL: 'http://api.example.com',
                    resilience: { timeout: { ms: 20 } }
                }
            });
            const instance = factory.get('api');
            const mock = new MockAdapter(transport(instance));
            mock.onGet('/hang').reply(() => new Promise(() => { /* never resolves */ }));

            await expect(instance.get('/hang')).rejects.toSatisfy(isTaskCancelledError);
            mock.restore();
        });

        it('aborts the request when the caller signal aborts', async () => {
            expect.assertions(1);
            const factory = new HttpProviderFactory({
                'api': {
                    baseURL: 'http://api.example.com',
                    resilience: { timeout: { ms: 5000 } }
                }
            });
            const instance = factory.get('api');
            const mock = new MockAdapter(transport(instance));
            mock.onGet('/hang').reply(() => new Promise(() => { /* never resolves */ }));

            const controller = new AbortController();
            const pending = instance.get('/hang', { signal: controller.signal });
            controller.abort();

            await expect(pending).rejects.toSatisfy(axios.isCancel);
            mock.restore();
        });

        it('still performs normal requests with a resilience policy configured', async () => {
            const factory = new HttpProviderFactory({
                'api': {
                    baseURL: 'http://api.example.com',
                    resilience: { timeout: { ms: 1000 }, circuitBreaker: {} }
                }
            });
            const instance = factory.get('api');
            const mock = new MockAdapter(transport(instance));
            mock.onGet('/ok').reply(200, { ok: true });

            const response = await instance.get('/ok');
            expect(response).toEqual({ ok: true });
            mock.restore();
        });

        it('honours a per-request adapter override when resilience is enabled', async () => {
            const factory = new HttpProviderFactory({
                'api': {
                    baseURL: 'http://api.example.com',
                    resilience: { timeout: { ms: 1000 } }
                }
            });
            const instance = factory.get('api');
            const requestAdapter = vi.fn(async (config: Parameters<AxiosAdapter>[0]) => ({
                config,
                data: { via: 'request-adapter' },
                headers: {},
                status: 200,
                statusText: 'OK'
            }));

            // A per-request adapter is transport-specific, so it is set through
            // the transport rather than the neutral client contract.
            const response = await transport(instance).get('/custom-adapter', {
                adapter: requestAdapter as AxiosAdapter
            });

            expect(response.data).toEqual({ via: 'request-adapter' });
            expect(requestAdapter).toHaveBeenCalledTimes(1);
        });
    });

    // Real servers: following a redirect is the Node transport's work, which an adapter mock replaces.
    describe('redirects', () => {
        const servers: Server[] = [];

        const listen = async (listener: RequestListener): Promise<string> => {
            const server = createServer(listener);
            servers.push(server);
            await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
            return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
        };

        /** Answers every request with JSON and keeps the headers it was sent. */
        const listenRecording = async (): Promise<{ url: string; received: IncomingHttpHeaders[] }> => {
            const received: IncomingHttpHeaders[] = [];
            const url = await listen((request, response) => {
                received.push(request.headers);
                response.setHeader('Content-Type', 'application/json').end('{"access_token":"t1"}');
            });
            return { url, received };
        };

        afterEach(async () => {
            await Promise.all(servers.splice(0).map((server) => new Promise((resolve) => server.close(resolve))));
        });

        it('sends no transport header to another origin', async () => {
            expect.assertions(4);
            const other = await listenRecording();
            const baseURL = await listen((_, response) => response.writeHead(302, { Location: `${other.url}/data` }).end());
            const client = new HttpProviderFactory({
                'test-api': {
                    baseURL,
                    auth: {
                        strategy: AuthStrategy.ApiKey,
                        key: { source: 'value', value: 'k1' },
                        transport: {
                            headers: [
                                { name: 'X-Api-Key', credential: 'value' },
                                { name: 'X-Client-Secret', value: 's1' }
                            ]
                        }
                    }
                }
            }).get('test-api');

            await client.get('/data', { headers: { 'X-Trace': 'kept' } });

            expect(other.received).toHaveLength(1);
            expect(other.received[0]).not.toHaveProperty('x-api-key');
            expect(other.received[0]).not.toHaveProperty('x-client-secret');
            expect(other.received[0]).toHaveProperty('x-trace', 'kept');
        });

        it('keeps the transport headers on a redirect within the same origin', async () => {
            expect.assertions(1);
            const received: IncomingHttpHeaders[] = [];
            const baseURL = await listen((request, response) => {
                if (request.url === '/old') {
                    response.writeHead(302, { Location: '/new' }).end();
                    return;
                }
                received.push(request.headers);
                response.end('{}');
            });
            const client = new HttpProviderFactory({
                'test-api': { baseURL, auth: { transport: { headers: [{ name: 'X-Api-Key', value: 'k1' }] } } }
            }).get('test-api');

            await client.get('/old');

            expect(received).toEqual([expect.objectContaining({ 'x-api-key': 'k1' })]);
        });

        it('sends no configured header of the token request to another origin', async () => {
            expect.assertions(2);
            const api = await listenRecording();
            const other = await listenRecording();
            const auth = await listen((_, response) => response.writeHead(302, { Location: `${other.url}/token` }).end());
            const client = new HttpProviderFactory({
                'test-api': {
                    baseURL: api.url,
                    auth: {
                        strategy: AuthStrategy.TokenExchange,
                        request: { method: 'GET', url: `${auth}/token`, headers: [{ name: 'X-Client-Secret', value: 's1' }] },
                        tokenExtractor: 'access_token',
                        transport: { headers: [{ name: 'Authorization', credential: 'value', prefix: 'Bearer ' }] }
                    }
                }
            }).get('test-api');

            await client.get('/data');

            expect(other.received).toHaveLength(1);
            expect(other.received[0]).not.toHaveProperty('x-client-secret');
        });
    });

    describe('onInstanceCreated seam', () => {
        it('runs for the provider client with its key and role', () => {
            const onInstanceCreated = vi.fn();
            const factory = new HttpProviderFactory({
                'api': { baseURL: 'http://api.example.com' }
            }, { onInstanceCreated });

            const instance = factory.get('api');

            expect(onInstanceCreated).toHaveBeenCalledExactlyOnceWith(transport(instance), 'api', 'client');
        });

        it('runs only once per key, matching instance caching', () => {
            const onInstanceCreated = vi.fn();
            const factory = new HttpProviderFactory({
                'api': { baseURL: 'http://api.example.com' }
            }, { onInstanceCreated });

            factory.get('api');
            factory.get('api');

            expect(onInstanceCreated).toHaveBeenCalledOnce();
        });

        it('runs for the token-exchange auth client with the auth role', () => {
            const onInstanceCreated = vi.fn();
            const factory = new HttpProviderFactory({
                'api': {
                    baseURL: 'http://api.example.com',
                    auth: {
                        strategy: AuthStrategy.TokenExchange,
                        request: { method: 'POST', url: 'https://auth.example.com/token' },
                        tokenExtractor: 'access_token',
                        transport: { headers: [{ name: 'Authorization', credential: 'value', prefix: 'Bearer ' }] }
                    }
                }
            }, { onInstanceCreated });

            factory.get('api');

            const roles = onInstanceCreated.mock.calls.map(([, , role]) => role);
            expect(roles).toEqual(expect.arrayContaining(['client', 'auth']));
        });

        it('registers before the auth interceptor, so it observes a raw 401', async () => {
            const seen: number[] = [];
            const factory = new HttpProviderFactory({
                'api': {
                    baseURL: 'http://api.example.com',
                    auth: {
                        strategy: AuthStrategy.None,
                        transport: { headers: [{ name: 'X-Api-Key', value: 'static' }] }
                    }
                }
            }, {
                onInstanceCreated: (instance) => {
                    instance.interceptors.response.use(
                        (response) => {
                            seen.push(response.status);
                            return response;
                        },
                        (error) => {
                            seen.push((error as { response?: { status?: number } }).response?.status ?? 0);
                            return Promise.reject(error);
                        }
                    );
                }
            });
            const instance = factory.get('api');
            const mock = new MockAdapter(transport(instance));
            mock.onGet('/data').replyOnce(401).onGet('/data').replyOnce(200, { ok: true });

            await expect(instance.get('/data')).resolves.toEqual({ ok: true });

            // The 401 is observed as itself before the auth retry recovers it —
            // this ordering is what lets integrations log the real exchange.
            expect(seen).toEqual([401, 200]);
            mock.restore();
        });
    });

    describe('schema validation integration', () => {
        it('createProvidersSchema validates a correct config', () => {
            enum ExternalApi { QRManager = 'qr-manager' }
            const schema = createProvidersSchema(Object.values(ExternalApi));
            const result = schema.safeParse({
                'qr-manager': { baseURL: 'http://localhost:4002' }
            });
            expect(result.success).toBe(true);
        });

        it('createProvidersSchema keeps resilience undefined when omitted', async () => {
            enum ExternalApi { QRManager = 'qr-manager' }
            const schema = createProvidersSchema(Object.values(ExternalApi));
            const parsed = schema.parse({
                'qr-manager': { baseURL: 'http://api.example.com' }
            });

            const factory = new HttpProviderFactory(parsed);
            const instance = factory.get(ExternalApi.QRManager);
            const mock = new MockAdapter(transport(instance));
            mock.onGet('/no-resilience').reply(500);

            await expect(instance.get('/no-resilience')).rejects.toThrow();
            expect(mock.history['get']).toHaveLength(1);
            mock.restore();
        });

        it('createProvidersSchema applies resilience defaults', () => {
            enum ExternalApi { QRManager = 'qr-manager' }
            const schema = createProvidersSchema(Object.values(ExternalApi));
            const parsed = schema.parse({
                'qr-manager': {
                    baseURL: 'http://localhost:4002',
                    resilience: {
                        retry: {},
                        circuitBreaker: {}
                    }
                }
            });

            expect(parsed['qr-manager'].resilience?.retry).toEqual({ count: 0, backoffMs: 250 });
            expect(parsed['qr-manager'].resilience?.circuitBreaker).toEqual({
                halfOpenAfterMs: 10000,
                threshold: 0.5,
                samplingDurationMs: 10000,
                minimumThroughput: 5
            });
        });
    });
});
