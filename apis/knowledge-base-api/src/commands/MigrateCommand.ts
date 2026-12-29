import { runJob } from '@radoslavirha/otel';
import { Logger } from '@radoslavirha/tsed-logger';
import { MigrationApplier, type MigrationRunResult } from '@radoslavirha/tsed-migrations';
import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { JOB_MIGRATE_UP, MIGRATIONS_TRACER_NAME, SPAN_MIGRATE_UP } from '../otel/telemetry.js';
import { PostgresMigrationsService } from '../services/PostgresMigrationsService.js';

/**
 * `migrate` command, run by the migration Job before each deploy. `up()` applies every pending
 * migration under the engine's advisory lock, then applies every reconciler: an HNSW index per
 * configured model and a `knowledge_bases` row per knowledge base.
 *
 * The whole run is one `runJob`: a root span, and `job.run.duration` with its outcome. A failure
 * is rethrown; the command entry point logs it and exits 1.
 */
@Injectable()
@Scope(ProviderScope.SINGLETON)
export class MigrateCommand {
    public constructor(
        private readonly logger: Logger,
        private readonly migrations: PostgresMigrationsService
    ) {}

    public async up(): Promise<MigrationRunResult> {
        return runJob({ name: JOB_MIGRATE_UP, tracer: MIGRATIONS_TRACER_NAME, spanName: SPAN_MIGRATE_UP }, async () =>
            new MigrationApplier(this.logger, this.migrations.createMigrator(), this.migrations.createReconcilers()).apply());
    }
}
