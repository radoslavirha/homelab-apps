import type { mongo } from 'mongoose';
import type { MigrationEvents } from '../core/MigrationEvents.js';
import type { MongoLeaseOptions } from './MongoLeaseOptions.js';

export interface MongoMigratorOptions {
    /** The connected database, e.g. `connection.db` of the app's mongoose connection. */
    readonly db: mongo.Db;
    /** Absolute path of the folder holding the migration files. */
    readonly directory: string;
    /** Where applied migrations are recorded. Default `migrations`. */
    readonly collectionName?: string;
    /** Where the lease lives. Default `migrations_lock`. */
    readonly lockCollectionName?: string;
    readonly lock?: Partial<MongoLeaseOptions>;
    /** Receives the run's events. */
    readonly events?: MigrationEvents;
    /** Names this runner in the lease. Default: a random UUID. */
    readonly owner?: string;
}
