import type { Logger } from '@radoslavirha/tsed-logger';
import { CommonUtils } from '@radoslavirha/utils';
import type { MigrationRunResult } from '../core/MigrationRunResult.js';
import type { Migrator } from '../core/Migrator.js';
import type { Reconciler } from '../core/Reconciler.js';
import { MigrationEventLogger } from './MigrationEventLogger.js';

/**
 * Applies every pending migration, then every reconciler in order, and logs both. The boot step
 * uses it in `APPLY`, the app's migration command wraps it in its own span, so both write the
 * same lines.
 *
 * Not a provider: the command must be able to use it without registering the boot step, whose
 * `$onInit` would run with the command's `injector().load()`.
 */
export class MigrationApplier {
    private readonly eventLogger: MigrationEventLogger;

    public constructor(
        private readonly logger: Logger,
        private readonly migrator: Migrator,
        private readonly reconcilers: readonly Reconciler[] = []
    ) {
        this.eventLogger = new MigrationEventLogger(logger);
    }

    /** Stops at the first failure and rethrows it without a log line. */
    public async apply(): Promise<MigrationRunResult> {
        const result = await this.eventLogger.during(this.migrator, () => this.migrator.up());
        const reconciled: string[] = [];

        for (const reconciler of this.reconcilers) {
            await reconciler.apply();
            reconciled.push(reconciler.name);
        }

        this.logger.info(
            CommonUtils.isEmpty(result.applied) ? 'No pending migrations.' : 'Migrations applied.',
            { event: MigrationEventLogger.EVENT, migrations: result.applied, reconciled }
        );

        return result;
    }
}
