import { fileURLToPath } from 'node:url';
import { Logger } from '@radoslavirha/tsed-logger';
import type { MigrationEvents, Migrator, Reconciler } from '@radoslavirha/tsed-migrations';
import { PostgresMigrator } from '@radoslavirha/tsed-migrations/postgres';
import { Inject, ProviderScope, Scope, Service } from '@tsed/di';
import { KnowledgeBaseReconciler } from '../storage/postgres/KnowledgeBaseReconciler.js';
import { MigrationSession } from '../storage/postgres/MigrationSession.js';
import { ModelIndexReconciler } from '../storage/postgres/ModelIndexReconciler.js';
import { PostgresConnectionOptions } from '../storage/postgres/PostgresConnectionOptions.js';
import { ConfigService } from './ConfigService.js';

/**
 * What the migration command and the boot step share: the PostgreSQL engine on a session of its
 * own, and the reconcilers for what configuration declares (an HNSW index per model, a row per
 * knowledge base).
 *
 * Kept apart from the boot step (`providers/MigrationsProvider.ts`) on purpose. The command
 * entry point must not register that provider: `injector().load()` runs every registered
 * provider's `$onInit`, and in `VERIFY` mode its `$onInit` would refuse to start before the
 * command could apply anything. Neither may it import `PostgresService`, whose pool the command
 * does not need.
 */
@Service()
@Scope(ProviderScope.SINGLETON)
export class PostgresMigrationsService {
    /** `src/migrations` in tests and local runs, `dist/migrations` in the image. */
    public static readonly DIRECTORY = fileURLToPath(new URL('../migrations', import.meta.url));
    /** Where the migrations are recorded since the first release: never rename it. */
    public static readonly TABLE = 'pgmigrations';

    public constructor(
        private readonly configService: ConfigService,
        private readonly connection: PostgresConnectionOptions,
        @Inject(Logger) private readonly logger: Logger
    ) {}

    public createMigrator(events?: MigrationEvents): Migrator {
        return new PostgresMigrator({
            connection: this.connection.client(),
            directory: PostgresMigrationsService.DIRECTORY,
            migrationsTable: PostgresMigrationsService.TABLE,
            events
        });
    }

    /** Models first: a knowledge base's row does not depend on them, but its search does. */
    public createReconcilers(): Reconciler[] {
        const session = new MigrationSession(this.connection.client());
        const log = this.logger.child('MIGRATIONS');
        const config = this.configService.config;

        return [
            new ModelIndexReconciler(session, config.embeddings.models, log),
            new KnowledgeBaseReconciler(session, config.knowledgeBases, log)
        ];
    }
}
