import { setTimeout as sleep } from 'node:timers/promises';
import type { MongoMigrationParams } from '../../../mongodb/MongoMigrationParams.js';

/** Records each execution, and takes long enough that two runners started together overlap. */
export const up = async ({ context: db }: MongoMigrationParams): Promise<void> => {
    await db.collection('runs').insertOne({ migration: 'first' });
    await sleep(200);
};
