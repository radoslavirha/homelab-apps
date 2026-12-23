import { setTimeout as sleep } from 'node:timers/promises';
import { CommonUtils } from '@radoslavirha/utils';
import type { mongo } from 'mongoose';
import { MigrationLockLostError } from './MigrationLockLostError.js';
import { MigrationLockTimeoutError } from './MigrationLockTimeoutError.js';
import type { MongoLeaseOptions } from './MongoLeaseOptions.js';

export interface MongoLeaseDocument {
    _id: string;
    owner: string;
    expiresAt: Date;
}

/**
 * A lease document, so two runners never apply migrations at once (spec D7). MongoDB runs
 * standalone here, with no transactions, so the lock is one document and every step is a
 * single atomic write:
 *
 * - **take**: `insertOne({ _id })`. A duplicate key means someone holds it.
 * - **take over**: an expired lease is replaced with `findOneAndUpdate` filtered on
 *   `expiresAt < now`, so of two waiters only one wins.
 * - **heartbeat**: the holder extends `expiresAt`, filtered on its own `owner`. Matching
 *   nothing means the lease was taken over: the lock is lost and the run stops.
 * - **release**: `deleteOne` filtered on `owner`, so a runner never frees someone else's lease.
 *
 * No TTL index: MongoDB's TTL monitor runs once a minute, so correctness cannot rest on it.
 * Expiry is judged by this process's clock; a skew between two runners shortens or lengthens
 * a lease by that much, which a lease of a minute absorbs.
 */
export class MongoLeaseLock {
    public static readonly LOCK_ID = 'migrate';
    private static readonly DUPLICATE_KEY = 11000;

    private heartbeat: NodeJS.Timeout | undefined;
    private expiresAt = 0;
    private lost = false;

    public constructor(
        private readonly collection: mongo.Collection<MongoLeaseDocument>,
        public readonly owner: string,
        private readonly options: MongoLeaseOptions
    ) {}

    public async acquire(): Promise<void> {
        const started = Date.now();

        while (!(await this.tryTake())) {
            if (Date.now() - started >= this.options.waitTimeoutMs) {
                const held = await this.collection.findOne({ _id: MongoLeaseLock.LOCK_ID });

                throw new MigrationLockTimeoutError(held?.owner, Date.now() - started);
            }

            await sleep(this.options.pollMs);
        }

        this.lost = false;
        this.scheduleHeartbeat();
    }

    /** @throws MigrationLockLostError once a heartbeat found the lease gone or expired. */
    public assertHeld(): void {
        if (this.lost || Date.now() >= this.expiresAt) {
            throw new MigrationLockLostError(this.owner);
        }
    }

    public async release(): Promise<void> {
        clearTimeout(this.heartbeat);
        this.heartbeat = undefined;
        await this.collection.deleteOne({ _id: MongoLeaseLock.LOCK_ID, owner: this.owner });
    }

    private async tryTake(): Promise<boolean> {
        const now = Date.now();
        const lease = { owner: this.owner, expiresAt: new Date(now + this.options.leaseMs) };

        try {
            await this.collection.insertOne({ _id: MongoLeaseLock.LOCK_ID, ...lease });
        } catch (error) {
            if (!this.isDuplicateKey(error)) {
                throw error;
            }

            const taken = await this.collection.findOneAndUpdate(
                { _id: MongoLeaseLock.LOCK_ID, expiresAt: { $lt: new Date(now) } },
                { $set: lease }
            );

            if (CommonUtils.isNull(taken)) {
                return false;
            }
        }

        this.expiresAt = lease.expiresAt.getTime();

        return true;
    }

    private scheduleHeartbeat(): void {
        this.heartbeat = setTimeout(() => void this.beat(), this.options.heartbeatMs);
        // A forgotten release must not keep the process alive.
        this.heartbeat.unref();
    }

    private async beat(): Promise<void> {
        const expiresAt = new Date(Date.now() + this.options.leaseMs);

        try {
            const result = await this.collection.updateOne(
                { _id: MongoLeaseLock.LOCK_ID, owner: this.owner },
                { $set: { expiresAt } }
            );

            if (result.matchedCount === 0) {
                this.lost = true;

                return;
            }

            this.expiresAt = expiresAt.getTime();
        } catch {
            // A failed heartbeat alone loses nothing: the lease still runs until `expiresAt`,
            // and `assertHeld` stops the run once that passes.
        }

        if (CommonUtils.notUndefined(this.heartbeat)) {
            this.scheduleHeartbeat();
        }
    }

    private isDuplicateKey(error: unknown): boolean {
        return (error as { code?: unknown } | undefined)?.code === MongoLeaseLock.DUPLICATE_KEY;
    }
}
