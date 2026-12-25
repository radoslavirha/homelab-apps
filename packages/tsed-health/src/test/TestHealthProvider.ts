import type { HealthConfig } from '@radoslavirha/health';
import { Injectable, ProviderScope } from '@tsed/di';
import { HealthCheckService } from '../HealthCheckService.js';

/**
 * Test-only `HealthCheckService` override.
 *
 * Mirrors `TestLoggerProvider` in `@radoslavirha/tsed-logger`. The base class takes its
 * configuration as an `@Opts` constructor parameter, so without an override it resolves
 * with the defaults only; an override supplies the configuration a test needs. Every
 * consumer does this anyway (`HealthProvider` in each API); the test suite is just another
 * consumer.
 *
 * Call `configure()` in `beforeEach` **before** bootstrapping the platform.
 */
@Injectable({ token: HealthCheckService, scope: ProviderScope.SINGLETON })
export class TestHealthProvider extends HealthCheckService {
    private static options: HealthConfig = {};

    public static configure(config: HealthConfig): void {
        TestHealthProvider.options = config;
    }

    public constructor() {
        super(TestHealthProvider.options);
    }
}
