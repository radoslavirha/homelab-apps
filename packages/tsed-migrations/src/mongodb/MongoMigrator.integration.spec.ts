import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { MigrationEvent } from '../core/MigrationEvent.js';
import { MigrationEventType } from '../core/MigrationEventType.enum.js';
import { MigrationEvents } from '../core/MigrationEvents.js';
import { MigrationFiles } from '../core/MigrationFiles.js';
import { TestDatabase } from '../test/TestDatabase.js';
import { TestMigrations } from '../test/TestMigrations.js';
import { MongoLeaseLock } from './MongoLeaseLock.js';
import { MongoMigrator } from './MongoMigrator.js';

const { FIRST_NAME, SECOND_NAME } = TestMigrations;

describe('MongoMigrator (real MongoDB)', () => {
    let database: TestDatabase;

    beforeEach(async () => {
        database = await TestDatabase.open();
    });
    afterEach(() => database.close());

    describe('Fresh run', () => {
        it('Should apply every migration once, in name order, record each by name and report it', async () => {
            expect.assertions(5);
            const events = new MigrationEvents();
            const seen: MigrationEvent[] = [];
            const migrator = new MongoMigrator({ db: database.db, directory: TestMigrations.ALL, events });

            events.subscribe((event) => seen.push(event));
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
