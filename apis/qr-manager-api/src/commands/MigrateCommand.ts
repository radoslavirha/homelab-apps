import { runJob } from '@radoslavirha/otel';
import { Logger } from '@radoslavirha/tsed-logger';
import { MigrationEvents, MigrationEventType, type MigrationEvent, type MigrationRunResult } from '@radoslavirha/tsed-migrations';
import { CommonUtils } from '@radoslavirha/utils';
import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { JOB_MIGRATE_UP, MIGRATIONS_TRACER_NAME, SPAN_MIGRATE_UP } from '../otel/telemetry.js';
import { MongoMigrationsService } from '../services/MongoMigrationsService.js';

/**
 * `migrate` command, run by the migration Job before each deploy. `up()` applies every pending
 * migration under the engine's lease lock, then applies every reconciler: the indexes the models
 * declare (the connection runs with `autoIndex: false`, so nothing else builds them).
 *
 * The whole run is one `runJob`: a root span, and `job.run.duration` with its outcome. A failure
 * is rethrown; the command entry point logs it and exits 1.
 */
@Injectable()
@Scope(ProviderScope.SINGLETON)
export class MigrateCommand {
    private static readonly EVENT = 'DB_MIGRATION';

    public constructor(
        private readonly logger: Logger,
        private readonly migrations: MongoMigrationsService
    ) {}

    public async up(): Promise<MigrationRunResult> {
        return runJob({ name: JOB_MIGRATE_UP, tracer: MIGRATIONS_TRACER_NAME, spanName: SPAN_MIGRATE_UP }, async () => {
            const events = new MigrationEvents();
            events.subscribe((event) => this.log(event));

            const result = await this.migrations.createMigrator(events).up();
            const reconciled: string[] = [];

            for (const reconciler of this.migrations.createReconcilers()) {
                await reconciler.apply();
                reconciled.push(reconciler.name);
            }

            this.logger.info(
                CommonUtils.isEmpty(result.applied) ? 'No pending migrations.' : 'Migrations applied.',
                { event: MigrateCommand.EVENT, migrations: result.applied, reconciled }
            );

            return result;
        });
    }

    /** Run failures are not logged here: they are rethrown, and the entry point logs them once. */
    private log(event: MigrationEvent): void {
        if (event.type === MigrationEventType.RunStarted && !CommonUtils.isEmpty(event.pending)) {
            this.logger.info('Applying migrations.', { event: MigrateCommand.EVENT, pending: event.pending });
        } else if (event.type === MigrationEventType.MigrationApplied) {
            this.logger.info('Migration applied.', { event: MigrateCommand.EVENT, migration: event.name, durationMs: event.durationMs });
        } else if (event.type === MigrationEventType.FolderMissing) {
            this.logger.warn('The migrations folder does not exist; read as holding none.', { event: MigrateCommand.EVENT, directory: event.directory });
        }
    }
}
