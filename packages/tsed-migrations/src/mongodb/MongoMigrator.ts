import { randomUUID } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { CommonUtils, DefaultsUtil } from '@radoslavirha/utils';
import type { mongo } from 'mongoose';
import { MongoDBStorage, Umzug, type MigrationParams } from 'umzug';
import { MigrationDefinitionError } from '../core/MigrationDefinitionError.js';
import { MigrationEventType } from '../core/MigrationEventType.enum.js';
import { MigrationEvents } from '../core/MigrationEvents.js';
import type { MigrationFile } from '../core/MigrationFile.js';
import { MigrationFiles } from '../core/MigrationFiles.js';
import { MigrationOrderCheck } from '../core/MigrationOrderCheck.js';
import type { MigrationRunResult } from '../core/MigrationRunResult.js';
import { MigrationsBehindError } from '../core/MigrationsBehindError.js';
import type { MigrationVerifyResult } from '../core/MigrationVerifyResult.js';
import type { Migrator } from '../core/Migrator.js';
import { MongoLeaseLock, type MongoLeaseDocument } from './MongoLeaseLock.js';
import type { MongoLeaseOptions } from './MongoLeaseOptions.js';
import type { MongoMigrationParams } from './MongoMigrationParams.js';
import type { MongoMigratorOptions } from './MongoMigratorOptions.js';

/**
 * The MongoDB engine: umzug with `MongoDBStorage` for the record of applied migrations, plus
 * what umzug leaves out: the lease lock, the order check, and names without extensions.
 *
 * "Applied" is read from the storage, not from `umzug.executed()`, which drops every record
 * this release has no file for: a database that is ahead would look up to date, and the
 * order check would miss migrations a newer release applied.
 *
 * Migrations run one at a time, and the lease is checked before each, so a runner that lost
 * its lease stops between migrations. A migration that is running cannot be interrupted, which
 * is why every Mongo migration must be idempotent and resumable.
 */
export class MongoMigrator implements Migrator {
    public static readonly DEFAULT_LEASE: MongoLeaseOptions = {
        leaseMs: 60_000,
        heartbeatMs: 15_000,
        pollMs: 1_000,
        waitTimeoutMs: 300_000
    };

    public readonly events = new MigrationEvents();

    private readonly files = new MigrationFiles(this.events);
    private readonly orderCheck = new MigrationOrderCheck();
    private readonly lock: MongoLeaseLock;
    private readonly storage: MongoDBStorage;
    private umzug?: Umzug<mongo.Db>;
    private known = new Set<string>();

    public constructor(private readonly options: MongoMigratorOptions) {
        this.lock = new MongoLeaseLock(
            options.db.collection<MongoLeaseDocument>(DefaultsUtil.string(options.lockCollectionName, 'migrations_lock')),
            DefaultsUtil.string(options.owner, randomUUID()),
            { ...MongoMigrator.DEFAULT_LEASE, ...options.lock }
        );
        this.storage = new MongoDBStorage({
            collection: options.db.collection(DefaultsUtil.string(options.collectionName, 'migrations'))
        });
    }

    public async up(): Promise<MigrationRunResult> {
        const started = Date.now();

        try {
            const umzug = await this.getUmzug();
            const applied = await this.locked(() => this.applyPending(umzug));

            this.events.emit({ type: MigrationEventType.RunFinished, applied, durationMs: Date.now() - started });

            return { applied };
        } catch (error) {
            this.events.emit({ type: MigrationEventType.RunFailed, error, durationMs: Date.now() - started });
            throw error;
        }
    }

    public async pending(): Promise<string[]> {
        return this.pendingNames(await this.getUmzug());
    }

    public async verify(): Promise<MigrationVerifyResult> {
        const umzug = await this.getUmzug();
        const pending = await this.pendingNames(umzug);

        if (!CommonUtils.isEmpty(pending)) {
            throw new MigrationsBehindError(pending);
        }

        const applied = await this.storage.executed();

        return { applied, ahead: applied.filter((name) => !this.known.has(name)) };
    }

    /**
     * The error of `work` wins over a failure to give the lock back, which usually has the same
     * cause (the database went away). A lease left behind expires on its own.
     */
    private async locked<T>(work: () => Promise<T>): Promise<T> {
        await this.lock.acquire();
        let result: T;

        try {
            result = await work();
        } catch (error) {
            await this.lock.release().catch(() => undefined);
            throw error;
        }

        await this.lock.release();

        return result;
    }

    private async applyPending(umzug: Umzug<mongo.Db>): Promise<string[]> {
        const applied = await this.storage.executed();
        const pending = await this.pendingNames(umzug);

        this.orderCheck.assert(applied, pending);
        this.events.emit({ type: MigrationEventType.RunStarted, pending });

        for (const name of pending) {
            this.lock.assertHeld();
            const started = Date.now();

            await umzug.up({ migrations: [name] });
            this.events.emit({ type: MigrationEventType.MigrationApplied, name, durationMs: Date.now() - started });
        }

        return pending;
    }

    private async pendingNames(umzug: Umzug<mongo.Db>): Promise<string[]> {
        return (await umzug.pending()).map((migration) => migration.name);
    }

    /** Built on first use: listing the folder is async, and a bad folder should fail the call, not the constructor. */
    private async getUmzug(): Promise<Umzug<mongo.Db>> {
        if (CommonUtils.isUndefined(this.umzug)) {
            const files = await this.files.list(this.options.directory);

            this.known = new Set(files.map((file) => file.name));

            this.umzug = new Umzug<mongo.Db>({
                migrations: files.map((file) => ({
                    name: file.name,
                    path: file.path,
                    up: async (params: MigrationParams<mongo.Db>) => this.run(file, params)
                })),
                context: this.options.db,
                storage: this.storage,
                // The app logs from the events; umzug's own lines would only repeat them.
                logger: undefined
            });
        }

        return this.umzug;
    }

    private async run(file: MigrationFile, params: MongoMigrationParams): Promise<void> {
        const module = await import(pathToFileURL(file.path).href) as { up?: ((params: MongoMigrationParams) => Promise<void>) | object };

        if (!CommonUtils.isFunction(module.up)) {
            throw new MigrationDefinitionError(`Migration ${file.name} (${file.path}) exports no "up" function.`);
        }

        await module.up(params);
    }
}
