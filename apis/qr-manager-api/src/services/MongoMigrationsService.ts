import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { MigrationEvents, Migrator } from '@radoslavirha/tsed-migrations';
import { MongoIndexReconciler, MongoMigrator } from '@radoslavirha/tsed-migrations/mongodb';
import { CommonUtils } from '@radoslavirha/utils';
import { Inject, ProviderScope, Scope, Service } from '@tsed/di';
import { MongooseService, type MongooseModel } from '@tsed/mongoose';
import { QrCodeMongoDTO } from '../storage/qr-mongo/dto/QrCodeMongoDTO.js';

/**
 * What the migration command and the boot step share: the MongoDB engine on this app's
 * connection, and the index reconcile over this app's models.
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

    private readonly reconciler = new MongoIndexReconciler();

    public constructor(
        private readonly mongoose: MongooseService,
        @Inject(QrCodeMongoDTO) private readonly qrCodes: MongooseModel<QrCodeMongoDTO>
    ) {}

    /**
     * Whether the app opened its MongoDB connection. When it did not (`mongodb` disabled or
     * missing in the configuration), the models are bound to a connection that never opens,
     * and every query on them waits forever.
     */
    public isConnected(): boolean {
        return this.mongoose.has();
    }

    /** @throws Error when there is no connection, instead of waiting forever on one. */
    public createMigrator(events?: MigrationEvents): Migrator {
        const db = this.qrCodes.db.db;

        if (!this.isConnected() || CommonUtils.isNil(db)) {
            throw new Error('MongoDB is not connected: migrations need `mongodb.enabled: true` and `mongodb.url` in the configuration.');
        }

        return new MongoMigrator({ db, directory: MongoMigrationsService.DIRECTORY, events });
    }

    /** Creates every index the models declare, awaited; never drops one. @returns the model names. */
    public async reconcile(): Promise<string[]> {
        return this.reconciler.ensureDeclaredIndexes([this.qrCodes]);
    }
}
