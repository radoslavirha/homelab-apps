import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MigrationEvent } from '../core/MigrationEvent.js';
import { MigrationEventType } from '../core/MigrationEventType.enum.js';
import { MigrationFiles } from '../core/MigrationFiles.js';
import { MigrationOrderError } from '../core/MigrationOrderError.js';
import { TestDatabase } from '../test/TestDatabase.js';
import { TestMigrations } from '../test/TestMigrations.js';
import { MigrationLockLostError } from './MigrationLockLostError.js';
import { MongoLeaseLock } from './MongoLeaseLock.js';
import { MongoMigrator } from './MongoMigrator.js';

const { FIRST_NAME, SECOND_NAME } = TestMigrations;

describe('MongoMigrator (real MongoDB)', () => {
    let database: TestDatabase;

    const recording = (migrator: MongoMigrator): MigrationEvent[] => {
        const seen: MigrationEvent[] = [];

        migrator.events.subscribe((event) => seen.push(event));

        return seen;
    };

    beforeEach(async () => {
        database = await TestDatabase.open();
    });
    afterEach(async () => {
        vi.useRealTimers();
        vi.restoreAllMocks();
        await database.close();
    });

    describe('Fresh run', () => {
        it('Should apply every migration once, in name order, record each by name and report it', async () => {
            expect.assertions(5);
            const migrator = new MongoMigrator({ db: database.db, directory: TestMigrations.ALL });
            const seen = recording(migrator);

            const result = await migrator.up();

            expect(result.applied).toEqual([FIRST_NAME, SECOND_NAME]);
            expect(await database.runs()).toEqual(['first', 'second']);
            expect((await database.db.collection('migrations').find().toArray()).map((record) => record.migrationName))
                .toEqual([FIRST_NAME, SECOND_NAME]);
            // The lease is released once the run ends.
            expect(await database.db.collection('migrations_lock').countDocuments({ _id: MongoLeaseLock.LOCK_ID as never })).toBe(0);
            expect(seen).toEqual([
                { type: MigrationEventType.RunStarted, pending: [FIRST_NAME, SECOND_NAME] },
                { type: MigrationEventType.MigrationApplied, name: FIRST_NAME, durationMs: expect.any(Number) },
                { type: MigrationEventType.MigrationApplied, name: SECOND_NAME, durationMs: expect.any(Number) },
                { type: MigrationEventType.RunFinished, applied: [FIRST_NAME, SECOND_NAME], durationMs: expect.any(Number) }
            ]);
        });
    });

    describe('Re-run', () => {
        it('Should do nothing when every migration is applied', async () => {
            expect.assertions(3);
            await new MongoMigrator({ db: database.db, directory: TestMigrations.ALL }).up();
            const migrator = new MongoMigrator({ db: database.db, directory: TestMigrations.ALL });

            const result = await migrator.up();

            expect(result.applied).toEqual([]);
            expect(await migrator.pending()).toEqual([]);
            expect(await database.runs()).toEqual(['first', 'second']);
        });
    });

    describe('Two runners at once', () => {
        it('Should apply each migration exactly once', async () => {
            expect.assertions(2);
            const lock = { pollMs: 50 };
            const a = new MongoMigrator({ db: database.db, directory: TestMigrations.ALL, owner: 'a', lock });
            const b = new MongoMigrator({ db: database.db, directory: TestMigrations.ALL, owner: 'b', lock });

            const results = await Promise.all([a.up(), b.up()]);

            // The second runner waits for the lease, then finds nothing pending.
            expect(results.map((result) => result.applied).sort((x, y) => y.length - x.length))
                .toEqual([[FIRST_NAME, SECOND_NAME], []]);
            expect(await database.runs()).toEqual(['first', 'second']);
        });
    });

    describe('Order check', () => {
        it('Should apply nothing when a pending migration sorts before an applied one, and release the lease', async () => {
            expect.assertions(4);
            // Applied by a newer release; both fixture migrations sort before it.
            await database.db.collection('migrations').insertOne({ migrationName: '2026.01.03T00.00.00.third' });
            const migrator = new MongoMigrator({ db: database.db, directory: TestMigrations.ALL });
            const seen = recording(migrator);

            await expect(migrator.up()).rejects.toThrow(expect.objectContaining({
                constructor: MigrationOrderError,
                outOfOrder: [FIRST_NAME, SECOND_NAME],
                lastApplied: '2026.01.03T00.00.00.third'
            }));
            expect(await database.runs()).toEqual([]);
            expect(seen.map((event) => event.type)).toEqual([MigrationEventType.RunFailed]);
            expect(await database.db.collection('migrations_lock').countDocuments()).toBe(0);
        });
    });

    describe('Lease lost during a run', () => {
        it('Should stop before the next migration', async () => {
            expect.assertions(2);
            // Only the clock is set by the test: with a short lease instead, a busy machine loses it
            // before the first migration starts.
            vi.useFakeTimers({ toFake: ['Date'] });
            const migrator = new MongoMigrator({ db: database.db, directory: TestMigrations.ALL });

            migrator.events.subscribe((event) => {
                if (event.type === MigrationEventType.MigrationApplied) {
                    vi.setSystemTime(Date.now() + MongoMigrator.DEFAULT_LEASE.leaseMs);
                }
            });

            await expect(migrator.up()).rejects.toThrow(MigrationLockLostError);
            expect(await database.runs()).toEqual(['first']);
        });
    });

    describe('Failure to release the lease', () => {
        const released = new Error('connect ECONNREFUSED');

        beforeEach(() => {
            vi.spyOn(MongoLeaseLock.prototype, 'release').mockRejectedValue(released);
        });

        it('Should report the error of the migration when that failed too', async () => {
            expect.assertions(2);
            const migrator = new MongoMigrator({ db: database.db, directory: TestMigrations.FAILING });
            const seen = recording(migrator);

            await expect(migrator.up()).rejects.toThrow('Row 7 has no name');

            expect(seen.at(-1)).toEqual({
                type: MigrationEventType.RunFailed,
                error: expect.objectContaining({ message: expect.stringContaining('Row 7 has no name') }),
                durationMs: expect.any(Number)
            });
        });

        it('Should fail a run that applied everything', async () => {
            expect.assertions(3);
            const migrator = new MongoMigrator({ db: database.db, directory: TestMigrations.ALL });
            const seen = recording(migrator);

            await expect(migrator.up()).rejects.toBe(released);

            expect(seen.at(-1)).toEqual({ type: MigrationEventType.RunFailed, error: released, durationMs: expect.any(Number) });
            expect(await database.runs()).toEqual(['first', 'second']);
        });
    });

    describe('Names from .ts and .js files', () => {
        it('Should give a compiled migration the same name as its source', async () => {
            expect.assertions(3);
            const files = new MigrationFiles();
            await new MongoMigrator({ db: database.db, directory: TestMigrations.ALL }).up();
            const compiled = new MongoMigrator({ db: database.db, directory: TestMigrations.JS });

            expect((await files.list(TestMigrations.JS)).map((file) => file.name))
                .toEqual((await files.list(TestMigrations.ALL)).map((file) => file.name));
            // Applied from src/*.ts, so nothing is pending from dist/*.js.
            expect(await compiled.pending()).toEqual([]);
            expect(await compiled.verify()).toEqual({ applied: [FIRST_NAME, SECOND_NAME], ahead: [] });
        });
    });
});
