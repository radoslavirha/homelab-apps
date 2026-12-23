import { HealthStatus } from '@radoslavirha/health';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { HealthCheckService } from './HealthCheckService.js';

/**
 * A file of its own: `HealthCheckService.spec.ts` imports `TestHealthProvider`, which replaces
 * the token for the whole file, so the base class is never what DI resolves there.
 */
describe('HealthCheckService without an override', () => {
    beforeEach(PlatformTest.create);
    afterEach(PlatformTest.reset);

    // The config parameter is emitted as `Object` in `design:paramtypes`; without `@Opts`,
    // resolution fails with "Given token is undefined".
    it('Should resolve through DI with the default configuration', async () => {
        expect.assertions(2);

        const service = PlatformTest.get<HealthCheckService>(HealthCheckService);

        expect(service).toBeInstanceOf(HealthCheckService);
        await expect(service.report()).resolves.toMatchObject({ status: HealthStatus.Pass });
    });
});
