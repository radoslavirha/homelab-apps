import type { Logger } from '@radoslavirha/tsed-logger';
import { CommonUtils } from '@radoslavirha/utils';
import type { OnInit } from '@tsed/di';
import { MigrationMode } from '../core/MigrationMode.enum.js';
import type { MigrationEvent } from '../core/MigrationEvent.js';
import { MigrationEvents } from '../core/MigrationEvents.js';
import { MigrationEventType } from '../core/MigrationEventType.enum.js';
import type { MigrationRunResult } from '../core/MigrationRunResult.js';
import type { MigrationsConfig } from '../core/MigrationsConfigSchema.js';
import type { MigrationVerifyResult } from '../core/MigrationVerifyResult.js';
import type { Migrator } from '../core/Migrator.js';
import type { ReconcileDrift } from '../core/ReconcileDrift.js';
import { ReconcileDriftError } from '../core/ReconcileDriftError.js';
import type { Reconciler } from '../core/Reconciler.js';

/**
 * Runs at boot (`$onInit`), by the configured mode (spec D6):
 *
 * - `APPLY` (the default; local runs and tests): `up`, then every reconciler's `apply()`.
 * - `VERIFY` (deployed pods): applies nothing. Boot fails when the database is behind
 *   (`MigrationsBehindError`) or when a reconciler's `check()` reports drift
 *   (`ReconcileDriftError`). A database that is ahead is accepted with an info line (a rollback,
 *   or a canary's older pods), and so is state beyond what the reconcilers declare.
 *
 * The app's migration command does not use this class: `injector().load()` runs every registered
 * provider's `$onInit`, so in `VERIFY` the command would refuse to start before applying. The
 * command runs the engine's `up` and every reconciler's `apply()` itself, taking both from a
 * service it shares with the subclass.
 *
 * Abstract, because the engine needs a live connection the app owns. The app subclasses it as
 * one provider, after the connection it uses (an `@Inject`ed model resolves only once mongoose
 * has connected):
 *
 * ```ts
 * @Injectable()
 * @Scope(ProviderScope.SINGLETON)
 * export class MigrationsProvider extends MigrationsBootStep {
 *     public constructor(configService: ConfigService, @Inject(Logger) logger: Logger, @Inject(QrCodeMongoDTO) private readonly qrCodes: MongooseModel<QrCodeMongoDTO>) {
 *         super(logger, configService.config.migrations);
 *     }
 *
 *     protected createMigrator(events: MigrationEvents): Migrator {
 *         return new MongoMigrator({ db: this.qrCodes.db.db as mongo.Db, directory: MIGRATIONS_DIR, events });
 *     }
 *
 *     protected createReconcilers(): Reconciler[] {
 *         return [new MongoIndexReconciler([this.qrCodes])];
 *     }
 * }
 * ```
 */
export abstract class MigrationsBootStep implements OnInit {
    private static readonly EVENT = 'DB_MIGRATION';

    private readonly events = new MigrationEvents();
    private migrator?: Migrator;
    private reconcilers?: Reconciler[];

    protected constructor(
        protected readonly logger: Logger,
        protected readonly config: MigrationsConfig
    ) {
        this.events.subscribe((event) => this.log(event));
    }

    public async $onInit(): Promise<void> {
        if (this.config.mode === MigrationMode.Verify) {
            await this.verify();
        } else {
            await this.apply();
        }
    }

    /** Applies every pending migration, then every reconciler. */
    public async apply(): Promise<MigrationRunResult> {
        const result = await this.getMigrator().up();

        if (CommonUtils.isEmpty(result.applied)) {
            this.logger.info('No pending migrations.', { event: MigrationsBootStep.EVENT });
        } else {
            this.logger.info('Migrations applied.', { event: MigrationsBootStep.EVENT, migrations: result.applied });
        }

        for (const reconciler of this.getReconcilers()) {
            await reconciler.apply();
            this.logger.info('Reconciled.', { event: MigrationsBootStep.EVENT, reconciler: reconciler.name });
        }

        return result;
    }

    /**
     * @throws MigrationsBehindError when a bundled migration is not applied.
     * @throws ReconcileDriftError when a reconciler reports missing or different state.
     */
    public async verify(): Promise<MigrationVerifyResult> {
        const result = await this.getMigrator().verify();

        if (!CommonUtils.isEmpty(result.ahead)) {
            this.logger.info('The database is ahead of this release; accepted.', { event: MigrationsBootStep.EVENT, ahead: result.ahead });
        }

        await this.check();

        this.logger.info('Database verified.', {
            event: MigrationsBootStep.EVENT,
            migrations: result.applied.length,
            reconcilers: this.getReconcilers().map((reconciler) => reconciler.name)
        });

        return result;
    }

    /**
     * Called on first use, when the app's connection is open. Pass `events` to the engine: the
     * boot step logs a missing migrations folder from them.
     */
    protected abstract createMigrator(events: MigrationEvents): Migrator;

    /**
     * What the code or config declares beyond the numbered migrations (Mongo indexes, rows per
     * configured item). Called on first use, like `createMigrator()`. None by default.
     */
    protected createReconcilers(): Reconciler[] {
        return [];
    }

    /** Run outcomes are logged by `apply()` and `verify()`; only what they cannot see is logged here. */
    private log(event: MigrationEvent): void {
        if (event.type === MigrationEventType.FolderMissing) {
            this.logger.warn('The migrations folder does not exist; read as holding none.', { event: MigrationsBootStep.EVENT, directory: event.directory });
        }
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
        this.migrator ??= this.createMigrator(this.events);

        return this.migrator;
    }
}
