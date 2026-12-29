import { runJob } from '@radoslavirha/otel';
import { Logger } from '@radoslavirha/tsed-logger';
import { MigrationApplier, type MigrationRunResult } from '@radoslavirha/tsed-migrations';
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
    public constructor(
        private readonly logger: Logger,
        private readonly migrations: MongoMigrationsService
    ) {}

    public async up(): Promise<MigrationRunResult> {
        return runJob({ name: JOB_MIGRATE_UP, tracer: MIGRATIONS_TRACER_NAME, spanName: SPAN_MIGRATE_UP }, async () =>
            new MigrationApplier(this.logger, this.migrations.createMigrator(), this.migrations.createReconcilers()).apply());
    }
}
