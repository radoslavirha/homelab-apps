import type { MongoMigrationParams } from '../../../mongodb/MongoMigrationParams.js';

export const up = async ({ context: db }: MongoMigrationParams): Promise<void> => {
    await db.collection('runs').insertOne({ migration: 'second' });
};
