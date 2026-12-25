import { TestTokenMinter } from '@radoslavirha/tsed-auth';
import { HealthCheckService } from '@radoslavirha/tsed-health';
import { CircuitState, HttpProviderService } from '@radoslavirha/tsed-http-provider';
import { PlatformTest } from '@tsed/platform-http/testing';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import SuperTest from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UpstreamHealthCheck } from '../health/UpstreamHealthCheck.js';
import { ExternalApi } from '../models/config/ExternalApi.enum.js';
import { Server } from '../Server.js';
import { ConfigService } from '../services/ConfigService.js';

describe('HealthController (integration)', () => {
    let request: SuperTest.Agent;
    let http: HttpProviderService<ExternalApi>;

    beforeEach(PlatformTest.bootstrap(Server));
    beforeEach(() => {
        request = SuperTest(PlatformTest.callback());
        http = PlatformTest.get<HttpProviderService<ExternalApi>>(HttpProviderService);
    });
    afterEach(PlatformTest.reset);
    afterEach(vi.restoreAllMocks);

    /** Pretends the named upstreams' breakers are in the given cockatiel state. */
    const withBreakers = (states: Partial<Record<ExternalApi, CircuitState>>): void => {
        vi.spyOn(http, 'breakers').mockReturnValue(
            new Map(Object.entries(states).map(([api, state]) => [api as ExternalApi, { state: state as CircuitState }]))
        );
    };

    describe('Registration', () => {
        it('Should register exactly the expected checks', () => {
            const names = PlatformTest.get<HealthCheckService>(HealthCheckService)
                .checks()
                .map((check) => check.name);

            expect(names).toEqual(['upstream-apis']);
        });

        /**
         * This service's only dependencies are third-party HTTP APIs. A critical check
         * here would delete our own pods from Endpoints during an outage we cannot fix.
         * Asserted explicitly so nobody "fixes" it later.
         */
        it('Should register no critical check', () => {
            const checks = PlatformTest.get<HealthCheckService>(HealthCheckService).checks();

            expect(checks.every((check) => !check.critical)).toBe(true);
        });
    });

    describe('Upstream outage', () => {
        it('Should stay 200 on /health/ready when every upstream breaker is open', async () => {
            expect.assertions(2);
            // CircuitState.Open — both third-party APIs are effectively down.
            withBreakers({ [ExternalApi.ChmiPortal]: CircuitState.Open, [ExternalApi.ChmiOpendata]: CircuitState.Open });

            const ready = await request.get('/health/ready').expect(200);
            const detail = await request.get('/health').expect(200);

            // Degraded and visible, but never actionable by kubelet.
            expect(ready.body).toEqual({ status: 'warn' });
            expect(detail.body.checks['upstream-apis']).toEqual({
                status: 'warn',
                detail: 'degraded: CHMI_OPENDATA, CHMI_PORTAL'
            });
        });

        it('Should stay 200 on /health/live when every upstream breaker is open', async () => {
            expect.assertions(1);
            withBreakers({ [ExternalApi.ChmiPortal]: CircuitState.Open, [ExternalApi.ChmiOpendata]: CircuitState.Open });

            const response = await request.get('/health/live').expect(200);

            expect(response.body).toEqual({ status: 'pass' });
        });

        it('Should name only the degraded upstream', async () => {
            expect.assertions(1);
            withBreakers({ [ExternalApi.ChmiPortal]: CircuitState.Closed, [ExternalApi.ChmiOpendata]: CircuitState.Open });

            const response = await request.get('/health').expect(200);

            expect(response.body.checks['upstream-apis']).toEqual({
                status: 'warn',
                detail: 'degraded: CHMI_OPENDATA'
            });
        });

        // Half-open is recovering, not down — still degraded, still 200.
        it('Should warn while a breaker is half-open', async () => {
            expect.assertions(1);
            withBreakers({ [ExternalApi.ChmiPortal]: CircuitState.HalfOpen });

            const response = await request.get('/health').expect(200);

            expect(response.body.checks['upstream-apis'].status).toBe('warn');
        });

        // Real breakers, at the call volume of one map: no call rate per second would ever open them.
        it('Should warn once ČHMÚ is down for the few polls the map makes, with minimumCalls configured', async () => {
            expect.assertions(2);
            const upstream = createServer((_req, res) => {
                res.statusCode = 503;
                res.end();
            });
            await new Promise<void>((resolve) => upstream.listen(0, '127.0.0.1', resolve));
            const config = PlatformTest.get<ConfigService>(ConfigService).config;
            const opendata = {
                ...config.externalApis.CHMI_OPENDATA,
                baseURL: `http://127.0.0.1:${(upstream.address() as AddressInfo).port}`,
                resilience: { timeout: { ms: 10000 }, retry: { count: 2, backoffMs: 500 }, circuitBreaker: { minimumCalls: 5 } }
            };
            vi.spyOn(ConfigService.prototype, 'config', 'get').mockReturnValue({
                ...config,
                externalApis: { ...config.externalApis, CHMI_OPENDATA: opendata }
            } as ConfigService['config']);
            await PlatformTest.reset();
            await PlatformTest.bootstrap(Server)();
            request = SuperTest(PlatformTest.callback());
            const token = await TestTokenMinter.mint();

            const statuses: number[] = [];
            for (let poll = 0; poll < 3; poll++) {
                statuses.push((await request.get('/data-sources/radar/cities/iot').set('Authorization', `Bearer ${token}`)).status);
            }
            const health = await request.get('/health');
            await new Promise((resolve) => upstream.close(resolve));

            expect(statuses.every((status) => status >= 500)).toBe(true);
            expect(health.body.checks['upstream-apis']).toEqual({ status: 'warn', detail: 'degraded: CHMI_OPENDATA' });
        }, 30_000);
    });

    describe('Token endpoint outage', () => {
        it('Should name an upstream whose token breaker is open while its own is closed', async () => {
            expect.assertions(1);
            withBreakers({ [ExternalApi.ChmiPortal]: CircuitState.Closed });
            vi.spyOn(http, 'authBreakers').mockReturnValue(new Map([[ExternalApi.ChmiPortal, { state: CircuitState.Open }]]));

            const response = await request.get('/health').expect(200);

            expect(response.body.checks['upstream-apis']).toEqual({ status: 'warn', detail: 'degraded: CHMI_PORTAL' });
        });
    });

    describe('Healthy and unknown states', () => {
        it('Should pass when every breaker is closed', async () => {
            expect.assertions(1);
            withBreakers({ [ExternalApi.ChmiPortal]: CircuitState.Closed, [ExternalApi.ChmiOpendata]: CircuitState.Closed });

            const response = await request.get('/health').expect(200);

            expect(response.body).toEqual({
                status: 'pass',
                checks: { 'upstream-apis': { status: 'pass' } }
            });
        });

        /**
         * Clients are built lazily and an upstream may have no breaker configured at all.
         * No breaker means no evidence of a fault, which is `pass` — not a failure.
         */
        it('Should pass when no breaker exists yet', async () => {
            expect.assertions(1);
            withBreakers({});

            const response = await request.get('/health').expect(200);

            expect(response.body.checks['upstream-apis']).toEqual({ status: 'pass' });
        });
    });

    describe('UpstreamHealthCheck', () => {
        it('Should be non-critical', () => {
            expect(PlatformTest.get<UpstreamHealthCheck>(UpstreamHealthCheck).critical).toBe(false);
        });
    });
});
