import { HealthStatus } from '@radoslavirha/health';
import { injectable } from '@tsed/di';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HEALTH_CHECKS } from './HEALTH_CHECKS.js';
import { HealthCheckService } from './HealthCheckService.js';
import { TestHealthProvider } from './test/TestHealthProvider.js';

const check = vi.fn();

injectable(Symbol.for('test:hcs:counted'))
    .type(HEALTH_CHECKS)
    .factory(() => ({ name: 'counted', critical: true, check }))
    .token();

describe('HealthCheckService', () => {
    beforeEach(() => {
        check.mockReset();
        check.mockReturnValue({ status: HealthStatus.Pass });
        TestHealthProvider.configure({ cacheTtlMs: 0 });
    });
    beforeEach(PlatformTest.create);
    afterEach(PlatformTest.reset);

    it('Should evaluate each check once per evaluate() call', async () => {
        const service = PlatformTest.get<HealthCheckService>(HealthCheckService);

        await service.evaluate();

        expect(check).toHaveBeenCalledTimes(1);
    });

    it('Should leave the checks out of the report when the configuration says so', async () => {
        expect.assertions(2);
        TestHealthProvider.configure({ exposeDetail: false });
        await PlatformTest.reset();
        await PlatformTest.create();
        const service = PlatformTest.get<HealthCheckService>(HealthCheckService);

        await expect(service.evaluate()).resolves.toEqual({ ready: true, report: { status: HealthStatus.Pass } });
        await expect(service.report()).resolves.toEqual({ status: HealthStatus.Pass });
    });
});
