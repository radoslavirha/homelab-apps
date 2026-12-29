import { AuthConfigSchema, VerifierType } from '@radoslavirha/auth';
import { TEST_METHOD, TEST_SECRET } from '@radoslavirha/auth/testing';
import { BaseLogger } from '@radoslavirha/tsed-logger';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MockInstance } from 'vitest';
import { AuthenticationService } from './AuthenticationService.js';
import { OPEN_METHOD } from './test/OpenAccessController.js';
import { TestServer } from './test/TestServer.js';

const withEvent = (spy: MockInstance<BaseLogger['info']>, event: string) =>
    spy.mock.calls.filter(([, meta]) => (meta as { event?: string } | undefined)?.event === event);

describe('AuthenticationService in a starting server', () => {
    let info: MockInstance<BaseLogger['info']>;
    let warn: MockInstance<BaseLogger['warn']>;

    beforeEach(() => {
        info = vi.spyOn(BaseLogger.prototype, 'info');
        warn = vi.spyOn(BaseLogger.prototype, 'warn');
    });
    afterEach(async () => {
        vi.restoreAllMocks();
        await PlatformTest.reset();
    });

    it('logs once whom it trusts', async () => {
        expect.assertions(2);
        const service = new AuthenticationService(AuthConfigSchema.parse({
            [TEST_METHOD]: {
                type: VerifierType.BearerJwt,
                trustedIssuers: [{
                    name: 'test-issuer',
                    issuer: 'https://issuer.test/',
                    audience: 'test-audience',
                    key: { source: 'value', algorithm: 'HS256', value: TEST_SECRET }
                }]
            }
        }));

        await PlatformTest.bootstrap(TestServer, { imports: [{ token: AuthenticationService, use: service }] })();

        expect(withEvent(info, 'AUTH_CONFIG')).toEqual([
            [
                expect.stringContaining('https://issuer.test/'),
                {
                    event: 'AUTH_CONFIG',
                    issuers: [expect.objectContaining({ issuer: 'https://issuer.test/', audience: 'test-audience' })],
                    unauthenticated: []
                }
            ]
        ]);
        expect(withEvent(warn, 'AUTH_CONFIG')).toEqual([]);
    });

    it('logs it for the provider an app registers under the token, at warn when a method admits everybody', async () => {
        expect.assertions(2);

        await PlatformTest.bootstrap(TestServer)();

        expect(withEvent(warn, 'AUTH_CONFIG')).toEqual([
            [
                expect.any(String),
                expect.objectContaining({ unauthenticated: [expect.objectContaining({ method: OPEN_METHOD })] })
            ]
        ]);
        expect(withEvent(info, 'AUTH_CONFIG')).toEqual([]);
    });
});
