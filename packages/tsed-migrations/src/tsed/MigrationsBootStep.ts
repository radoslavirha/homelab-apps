import type { Logger } from '@radoslavirha/tsed-logger';
import { CommonUtils } from '@radoslavirha/utils';
import type { OnInit } from '@tsed/di';
import { MigrationMode } from '../core/MigrationMode.enum.js';
import type { MigrationRunResult } from '../core/MigrationRunResult.js';
import type { MigrationsConfig } from '../core/MigrationsConfigSchema.js';
import type { MigrationVerifyResult } from '../core/MigrationVerifyResult.js';
import type { Migrator } from '../core/Migrator.js';

/**
 * Runs at boot (`$onInit`), by the configured mode (spec D6):
 *
 * - `APPLY` (the default; local runs and tests): `up`, then the reconcile.
 * - `VERIFY` (deployed pods): applies nothing; boot fails when the database is behind, and a
 *   database that is ahead is accepted with an info line (a rollback, or a canary's older pods).
 *
 * The app's migration command does not use this class: `injector().load()` runs every registered
 * provider's `$onInit`, so in `VERIFY` the command would refuse to start before applying. The
 * command runs the engine's `up` and the reconcile itself, through a service it shares with the
 * subclass.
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
 *     protected createMigrator(): Migrator {
 *         return new MongoMigrator({ db: this.qrCodes.db.db as mongo.Db, directory: MIGRATIONS_DIR });
 *     }
 *
 *     protected async reconcile(): Promise<void> {
 *         await new MongoIndexReconciler().ensureDeclaredIndexes([this.qrCodes]);
 *     }
 * }
 * ```
 */
export abstract class MigrationsBootStep implements OnInit {
    private static readonly EVENT = 'DB_MIGRATION';

    private migrator?: Migrator;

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

    /** Applies every pending migration, then reconciles. */
    public async apply(): Promise<MigrationRunResult> {
        const result = await this.getMigrator().up();

        if (CommonUtils.isEmpty(result.applied)) {
            this.logger.info('No pending migrations.', { event: MigrationsBootStep.EVENT });
        } else {
            this.logger.info('Migrations applied.', { event: MigrationsBootStep.EVENT, migrations: result.applied });
        }

        await this.reconcile();

        return result;
    }

    /** @throws MigrationsBehindError when a bundled migration is not applied. */
    public async verify(): Promise<MigrationVerifyResult> {
        const result = await this.getMigrator().verify();

        if (!CommonUtils.isEmpty(result.ahead)) {
            this.logger.info('The database is ahead of this release; accepted.', { event: MigrationsBootStep.EVENT, ahead: result.ahead });
        }

        return result;
    }

    /** Called on first use, when the app's connection is open. */
    protected abstract createMigrator(): Migrator;

    /** Brings what the code declares (Mongo indexes) up to date after the migrations. None by default. */
    protected async reconcile(): Promise<void> {
        // Nothing to reconcile unless the app overrides this.
    }

    private getMigrator(): Migrator {
        this.migrator ??= this.createMigrator();

        return this.migrator;
    }
}
