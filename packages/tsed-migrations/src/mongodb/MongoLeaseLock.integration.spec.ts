import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { mongo } from 'mongoose';
import { TestDatabase } from '../test/TestDatabase.js';
import { MigrationLockLostError } from './MigrationLockLostError.js';
import { MigrationLockTimeoutError } from './MigrationLockTimeoutError.js';
import { MongoLeaseLock, type MongoLeaseDocument } from './MongoLeaseLock.js';
import type { MongoLeaseOptions } from './MongoLeaseOptions.js';

const OPTIONS: MongoLeaseOptions = { leaseMs: 60_000, heartbeatMs: 15_000, pollMs: 20, waitTimeoutMs: 2_000 };

/** Polls `assertHeld` until it throws, and returns what it threw. */
const waitUntilLost = (lock: MongoLeaseLock): Promise<unknown> => vi.waitFor(() => {
    try {
        lock.assertHeld();
    } catch (error) {
        return error;
    }
    throw new Error('Lease still held');
}, { timeout: 2_000, interval: 20 });

describe('MongoLeaseLock (real MongoDB)', () => {
    let database: TestDatabase;
    let collection: mongo.Collection<MongoLeaseDocument>;
    const locks: MongoLeaseLock[] = [];

    const lock = (owner: string, options: Partial<MongoLeaseOptions> = {}): MongoLeaseLock => {
        const created = new MongoLeaseLock(collection, owner, { ...OPTIONS, ...options });

        locks.push(created);

        return created;
    };
    const holder = async (): Promise<string | undefined> => (await collection.findOne({ _id: MongoLeaseLock.LOCK_ID }))?.owner;

    beforeEach(async () => {
        database = await TestDatabase.open();
        collection = database.db.collection<MongoLeaseDocument>('migrations_lock');
    });
    afterEach(async () => {
        vi.useRealTimers();
        // Stops any heartbeat a test left running.
        await Promise.all(locks.splice(0).map((created) => created.release()));
        await database.close();
    });

    describe('Waiting for a held lease', () => {
        it('Should give up after waitTimeoutMs and name the holder', async () => {
            expect.assertions(2);
            await collection.insertOne({ _id: MongoLeaseLock.LOCK_ID, owner: 'other', expiresAt: new Date(Date.now() + 60_000) });

            await expect(lock('me', { waitTimeoutMs: 200 }).acquire())
                .rejects.toThrow(expect.objectContaining({ constructor: MigrationLockTimeoutError, holder: 'other' }));
            expect(await holder()).toBe('other');
        });

        it('Should take the lease once its holder releases it', async () => {
            expect.assertions(1);
            const first = lock('first');

            await first.acquire();
            const waiting = lock('second').acquire();

            await first.release();
            await waiting;

            expect(await holder()).toBe('second');
        });
    });

    describe('Expired lease', () => {
        it('Should take over a lease whose holder stopped renewing it', async () => {
            expect.assertions(2);
            await collection.insertOne({ _id: MongoLeaseLock.LOCK_ID, owner: 'crashed', expiresAt: new Date(Date.now() - 1_000) });
            const taker = lock('me');

            await taker.acquire();

            expect(await holder()).toBe('me');
            expect(() => taker.assertHeld()).not.toThrow();
        });
    });

    describe('Losing the lease', () => {
        it('Should report the lease lost once a heartbeat finds another owner, and leave that owner\'s lease alone', async () => {
            expect.assertions(2);
            const held = lock('me', { heartbeatMs: 20 });

            await held.acquire();
            // What a takeover by another runner leaves behind.
            await collection.updateOne({ _id: MongoLeaseLock.LOCK_ID }, { $set: { owner: 'other' } });

            expect(await waitUntilLost(held)).toBeInstanceOf(MigrationLockLostError);
            await held.release();
            expect(await holder()).toBe('other');
        });

        it('Should report the lease lost once it expires without a heartbeat', async () => {
            expect.assertions(1);
            // The heartbeat would come long after the lease ran out.
            const held = lock('me', { leaseMs: 100, heartbeatMs: 60_000 });

            await held.acquire();

            expect(await waitUntilLost(held)).toBeInstanceOf(MigrationLockLostError);
        });

        it('Should keep the lease while heartbeats extend it', async () => {
            expect.assertions(1);
            // Only the clock is set by the test, so the lease cannot run out on a busy machine.
            vi.useFakeTimers({ toFake: ['Date'] });
            const beats = vi.spyOn(collection, 'updateOne');
            const held = lock('me', { heartbeatMs: 20 });
            const almostOneLease = OPTIONS.leaseMs * 0.9;

            await held.acquire();
            vi.setSystemTime(Date.now() + almostOneLease);
            // Of two heartbeats that end after this, the second also started after it.
            const done = beats.mock.settledResults.filter((result) => result.type === 'fulfilled').length;
            await vi.waitFor(() => {
                if (beats.mock.settledResults.filter((result) => result.type === 'fulfilled').length < done + 2) {
                    throw new Error('Heartbeats still to come');
                }
            }, { timeout: 5_000, interval: 20 });
            vi.setSystemTime(Date.now() + almostOneLease);

            expect(() => held.assertHeld()).not.toThrow();
        });
    });
});
