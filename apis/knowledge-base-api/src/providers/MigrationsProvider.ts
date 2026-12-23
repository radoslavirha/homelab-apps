import { Logger } from '@radoslavirha/tsed-logger';
import { MigrationsBootStep, type Migrator, type Reconciler } from '@radoslavirha/tsed-migrations';
import { Inject, Injectable, ProviderScope } from '@tsed/di';
import { ConfigService } from '../services/ConfigService.js';
import { PostgresMigrationsService } from '../services/PostgresMigrationsService.js';

/**
 * The boot step: at start-up the server applies (`migrations.mode: APPLY`, the default) or only
 * verifies (`VERIFY`) the migrations and what configuration declares. The injector awaits every
 * `$onInit` before the server listens, so readiness waits for it. The `migrate up` command does
 * not use it — see {@link PostgresMigrationsService} for why.
 */
@Injectable({ scope: ProviderScope.SINGLETON })
export class MigrationsProvider extends MigrationsBootStep {
    public constructor(
        configService: ConfigService,
        @Inject(Logger) logger: Logger,
        private readonly migrations: PostgresMigrationsService
    ) {
        super(logger, configService.config.migrations);
    }

    protected createMigrator(): Migrator {
        return this.migrations.createMigrator();
    }

    protected createReconcilers(): Reconciler[] {
        return this.migrations.createReconcilers();
    }
}
