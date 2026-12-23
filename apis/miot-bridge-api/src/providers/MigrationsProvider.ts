import { Logger } from '@radoslavirha/tsed-logger';
import { MigrationsBootStep, type MigrationEvents, type Migrator, type Reconciler } from '@radoslavirha/tsed-migrations';
import { Inject, Injectable, ProviderScope } from '@tsed/di';
import { ConfigService } from '../services/ConfigService.js';
import { MongoMigrationsService } from '../services/MongoMigrationsService.js';

/**
 * The boot step: at start-up the server applies (`migrations.mode: APPLY`, the default) or only
 * verifies (`VERIFY`) the migrations. The `migrate up` command does not use it — see
 * {@link MongoMigrationsService} for why.
 */
@Injectable({ scope: ProviderScope.SINGLETON })
export class MigrationsProvider extends MigrationsBootStep {
    public constructor(
        configService: ConfigService,
        @Inject(Logger) logger: Logger,
        private readonly migrations: MongoMigrationsService
    ) {
        super(logger, configService.config.migrations);
    }

    /**
     * Skips, with a warning, when the app has no MongoDB connection (the HTTP tests boot the
     * server without one). A deployed server always has one: a failed connection ends the
     * process before `$onInit`.
     */
    public async $onInit(): Promise<void> {
        if (!this.migrations.isConnected()) {
            this.logger.warn('MongoDB is not connected; migrations skipped.', { event: 'DB_MIGRATION' });

            return;
        }

        await super.$onInit();
    }

    protected createMigrator(events: MigrationEvents): Migrator {
        return this.migrations.createMigrator(events);
    }

    protected createReconcilers(): Reconciler[] {
        return this.migrations.createReconcilers();
    }
}
