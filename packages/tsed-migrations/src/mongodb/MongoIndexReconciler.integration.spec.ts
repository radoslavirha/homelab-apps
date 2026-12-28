import { setTimeout as sleep } from 'node:timers/promises';
import { Schema } from 'mongoose';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { TestDatabase } from '../test/TestDatabase.js';
import { MongoIndexReconciler } from './MongoIndexReconciler.js';

describe('MongoIndexReconciler (real MongoDB)', () => {
    let database: TestDatabase;

    beforeEach(async () => {
        database = await TestDatabase.open();
    });
    afterEach(() => database.close());

    describe('apply', () => {
        it('Should create the indexes only after mongoose has created the collection', async () => {
            expect.assertions(2);
            const steps: string[] = [];
            const schema = new Schema({ slug: { type: String, unique: true } });

            // mongoose creates the collection in the background; the delay makes the order certain.
            schema.pre('createCollection', async () => {
                await sleep(50);
            });
            schema.post('createCollection', () => {
                steps.push('collection created');
            });
            const things = database.connection.model('Thing', schema);

            things.on('index-single-start', () => steps.push('index started'));

            await new MongoIndexReconciler([things]).apply();
            await things.init();

            expect(steps).toEqual(['collection created', 'index started']);
            expect(await things.diffIndexes()).toEqual({ toDrop: [], toCreate: [] });
        });
    });
});
