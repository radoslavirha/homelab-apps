import { HealthCheckService } from '@radoslavirha/tsed-health';
import { Injectable, ProviderScope } from '@tsed/di';
import { ConfigService } from '../services/ConfigService.js';

/**
 * Supplies the API's health configuration to the shared service.
 *
 * Same override idiom as `LoggerProvider` and `HttpProviderProvider`. Nothing fails without it: `HealthCheckService` then
 * resolves with its defaults, and the `health` section of the configuration has no effect.
 */
@Injectable({ token: HealthCheckService, scope: ProviderScope.SINGLETON })
export class HealthProvider extends HealthCheckService {
    public constructor(configService: ConfigService) {
        super(configService.config.health ?? {});
    }
}
