import { Logger } from '@radoslavirha/tsed-logger';
import { Injectable, ProviderScope, Scope } from '@tsed/di';

/**
 * `migrate` command. No engine yet: `up()` only reports that there is nothing to run, so the
 * Job wiring (image, args, config mount, logs) can be proven before any migration exists.
 */
@Injectable()
@Scope(ProviderScope.SINGLETON)
export class MigrateCommand {
    constructor(private readonly logger: Logger) {}

    public up(): Promise<void> {
        this.logger.info('No migrations yet.', { event: 'DB_MIGRATION' });
        return Promise.resolve();
    }
}
