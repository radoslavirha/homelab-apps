import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { MigrationEvents, Migrator, Reconciler } from '@radoslavirha/tsed-migrations';
import { MongoMigrator } from '@radoslavirha/tsed-migrations/mongodb';
import { CommonUtils } from '@radoslavirha/utils';
import { ProviderScope, Scope, Service } from '@tsed/di';
import { MongooseService } from '@tsed/mongoose';

/**
 * What the migration command and the boot step share: the MongoDB engine on this app's
 * connection, and the reconcilers.
 *
 * Kept apart from the boot step (`providers/MigrationsProvider.ts`) on purpose. The command
 * entry point must not register that provider: `injector().load()` runs every registered
 * provider's `$onInit`, and in `VERIFY` mode its `$onInit` would refuse to start before the
 * command could apply anything.
 */
@Service()
@Scope(ProviderScope.SINGLETON)
export class MongoMigrationsService {
    /** `src/migrations/mongo` in tests and local runs, `dist/migrations/mongo` in the image. */
    public static readonly DIRECTORY = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'migrations', 'mongo');

    public constructor(private readonly mongoose: MongooseService) {}

    /**
     * Whether the app opened its MongoDB connection. The command entry point and the HTTP tests
     * that boot without `TestContainersMongo` have none.
     */
    public isConnected(): boolean {
        return this.mongoose.has();
    }

    /** @throws Error when there is no connection, instead of waiting forever on one. */
    public createMigrator(events?: MigrationEvents): Migrator {
        const db = this.mongoose.get()?.db;

        if (!this.isConnected() || CommonUtils.isNil(db)) {
            throw new Error('MongoDB is not connected: migrations need `mongodb.url` in the configuration.');
        }

        return new MongoMigrator({ db, directory: MongoMigrationsService.DIRECTORY, events });
    }

    /**
     * None yet. The server connects with `autoIndex`, so the models' indexes are built there, not
     * by a reconciler. Moving them here (and the connection to `autoIndex: false`) is a change of
     * its own.
     */
    public createReconcilers(): Reconciler[] {
        return [];
    }
}
