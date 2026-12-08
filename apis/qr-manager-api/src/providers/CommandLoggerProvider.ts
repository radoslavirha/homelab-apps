import { Logger } from '@radoslavirha/tsed-logger';
import { Injectable, ProviderScope } from '@tsed/di';
import { ConfigService } from '../services/ConfigService.js';

/**
 * The logger of the command entry point (`cli.ts`), in place of `LoggerProvider`: built from
 * `config.logger` alone. A command serves no request, so there is no caller to name and no
 * request log to shape, and it must not pull in the auth providers the HTTP logger depends on.
 */
@Injectable({ token: Logger, scope: ProviderScope.SINGLETON })
export class CommandLoggerProvider extends Logger {
    constructor(configService: ConfigService) {
        super(configService.config.logger);
    }
}
