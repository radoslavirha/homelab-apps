import type { Logger } from '@radoslavirha/tsed-logger';
import { CommonUtils } from '@radoslavirha/utils';
import type { OnInit } from '@tsed/di';
import { MigrationMode } from '../core/MigrationMode.enum.js';
import type { MigrationRunResult } from '../core/MigrationRunResult.js';
import type { MigrationsConfig } from '../core/MigrationsConfigSchema.js';
import type { MigrationVerifyResult } from '../core/MigrationVerifyResult.js';
import type { Migrator } from '../core/Migrator.js';
import type { ReconcileDrift } from '../core/ReconcileDrift.js';
import { ReconcileDriftError } from '../core/ReconcileDriftError.js';
import type { Reconciler } from '../core/Reconciler.js';
import { MigrationApplier } from './MigrationApplier.js';
import { MigrationEventLogger } from './MigrationEventLogger.js';

/**
 * Runs at boot (`$onInit`), by the configured mode:
 *
 * - `APPLY` (the default; local runs and tests): `up`, then every reconciler's `apply()`.
 * - `VERIFY` (deployed pods): applies nothing. Boot fails when the database is behind
 *   (`MigrationsBehindError`) or when a reconciler's `check()` reports drift
 *   (`ReconcileDriftError`). A database that is ahead is accepted with an info line (a rollback,
 *   or a canary's older pods), and so is state beyond what the reconcilers declare.
 *
 * The app's migration command does not use this class: `injector().load()` runs every registered
 * provider's `$onInit`, so in `VERIFY` the command would refuse to start before applying. The
 * command uses {@link MigrationApplier}, with the engine and the reconcilers from a service it
 * shares with the subclass.
 *
 * Abstract, because the engine needs a live connection the app owns. The app subclasses it as
 * one provider, after the connection it uses (an `@Inject`ed model resolves only once mongoose
 * has connected):
 *
 * ```ts
 * @Injectable()
 * @Scope(ProviderScope.SINGLETON)
 * export class MigrationsProvider extends MigrationsBootStep {
 *     public constructor(configService: ConfigService, @Inject(Logger) logger: Logger, private readonly migrations: MongoMigrationsService) {
 *         super(logger, configService.config.migrations);
 *     }
 *
 *     protected createMigrator(): Migrator {
 *         return this.migrations.createMigrator();
 *     }
 *
 *     protected createReconcilers(): Reconciler[] {
 *         return this.migrations.createReconcilers();
 *     }
 * }
 * ```
 */
export abstract class MigrationsBootStep implements OnInit {
    private migrator?: Migrator;
    private reconcilers?: Reconciler[];

    protected constructor(
        protected readonly logger: Logger,
        protected readonly config: MigrationsConfig
    ) {}

    public async $onInit(): Promise<void> {
        if (this.config.mode === MigrationMode.Verify) {
            await this.verify();
        } else {
            await this.apply();
        }
    }

    /** Applies every pending migration, then every reconciler. */
    public async apply(): Promise<MigrationRunResult> {
        return new MigrationApplier(this.logger, this.getMigrator(), this.getReconcilers()).apply();
    }

    /**
     * @throws MigrationsBehindError when a bundled migration is not applied.
     * @throws ReconcileDriftError when a reconciler reports missing or different state.
     */
    public async verify(): Promise<MigrationVerifyResult> {
        const migrator = this.getMigrator();
        const result = await new MigrationEventLogger(this.logger).during(migrator, () => migrator.verify());

        if (!CommonUtils.isEmpty(result.ahead)) {
            this.logger.info('The database is ahead of this release; accepted.', { event: MigrationEventLogger.EVENT, ahead: result.ahead });
        }

        await this.check();

        this.logger.info('Database verified.', {
            event: MigrationEventLogger.EVENT,
            migrations: result.applied.length,
            reconcilers: this.getReconcilers().map((reconciler) => reconciler.name)
        });

        return result;
    }

    /** Called on first use, when the app's connection is open. */
    protected abstract createMigrator(): Migrator;

    /**
     * What the code or config declares beyond the numbered migrations (Mongo indexes, rows per
     * configured item). Called on first use, like `createMigrator()`. None by default.
     */
    protected createReconcilers(): Reconciler[] {
        return [];
    }

    private async check(): Promise<void> {
        const drift: Record<string, ReconcileDrift[]> = {};

        for (const reconciler of this.getReconcilers()) {
            const found = await reconciler.check();

            if (!CommonUtils.isEmpty(found)) {
                drift[reconciler.name] = found;
            }
        }

        if (!CommonUtils.isEmpty(drift)) {
            throw new ReconcileDriftError(drift);
        }
    }

    private getReconcilers(): Reconciler[] {
        this.reconcilers ??= this.createReconcilers();

        return this.reconcilers;
    }

    private getMigrator(): Migrator {
        this.migrator ??= this.createMigrator();

        return this.migrator;
    }
}
