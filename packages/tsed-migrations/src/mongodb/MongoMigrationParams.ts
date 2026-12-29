import type { mongo } from 'mongoose';

/**
 * What a MongoDB migration's `up` receives. A migration file exports
 * `export const up = async ({ context: db }: MongoMigrationParams): Promise<void> => { … }`
 * and works on the raw driver with literals, never the app's models: those
 * change with later releases, and the migration must not.
 */
export interface MongoMigrationParams {
    readonly name: string;
    readonly path?: string;
    readonly context: mongo.Db;
}
