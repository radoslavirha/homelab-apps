import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { MigrationEvent } from '../core/MigrationEvent.js';
import { MigrationEventType } from '../core/MigrationEventType.enum.js';
import { MigrationOrderError } from '../core/MigrationOrderError.js';
import { MigrationsBehindError } from '../core/MigrationsBehindError.js';
import { TestMigrations } from '../test/TestMigrations.js';
import { TestPostgres } from '../test/TestPostgres.js';
import { PostgresMigrator } from './PostgresMigrator.js';

const { PG_FIRST_NAME, PG_SECOND_NAME } = TestMigrations;

describe('PostgresMigrator (real Postgres)', () => {
    let database: TestPostgres;

    const migrator = (directory: string, options: { lockTimeoutMs?: number } = {}): PostgresMigrator =>
        new PostgresMigrator({ connection: database.connection, directory, ...options });

    const recording = (engine: PostgresMigrator): MigrationEvent[] => {
        const seen: MigrationEvent[] = [];

        engine.events.subscribe((event) => seen.push(event));

        return seen;
    };

    beforeEach(async () => {
        database = await TestPostgres.open();
    });
    afterEach(() => database.close());

    describe('up', () => {
        it('Should apply every migration once, in name order, record each by name and report the run', async () => {
            expect.assertions(4);
            const engine = migrator(TestMigrations.PG_ALL);
            const seen = recording(engine);

            const result = await engine.up();

            expect(result.applied).toEqual([PG_FIRST_NAME, PG_SECOND_NAME]);
            expect(await database.runs()).toEqual(['first', 'second']);
            expect(await database.recorded()).toEqual([PG_FIRST_NAME, PG_SECOND_NAME]);
            expect(seen).toEqual([{ type: MigrationEventType.RunFinished, applied: [PG_FIRST_NAME, PG_SECOND_NAME], durationMs: expect.any(Number) }]);
        });

        it('Should do nothing when every migration is applied', async () => {
            expect.assertions(3);
            await migrator(TestMigrations.PG_ALL).up();

            const result = await migrator(TestMigrations.PG_ALL).up();

            expect(result.applied).toEqual([]);
            expect(await migrator(TestMigrations.PG_ALL).pending()).toEqual([]);
            expect(await database.runs()).toEqual(['first', 'second']);
        });

        it('Should apply nothing when the folder does not exist, and report it', async () => {
            expect.assertions(3);
            const directory = path.join(TestMigrations.PG_ALL, 'missing');
            const engine = migrator(directory);
            const seen = recording(engine);

            const result = await engine.up();

            expect(result.applied).toEqual([]);
            expect(seen).toEqual([
                { type: MigrationEventType.FolderMissing, directory },
                { type: MigrationEventType.RunFinished, applied: [], durationMs: expect.any(Number) }
            ]);
            expect(await migrator(directory).verify()).toEqual({ applied: [], ahead: [] });
        });

        it('Should run two concurrent runs one after the other, applying each migration once', async () => {
            expect.assertions(2);

            const results = await Promise.all([migrator(TestMigrations.PG_ALL).up(), migrator(TestMigrations.PG_ALL).up()]);

            expect(results.flatMap((result) => result.applied).sort()).toEqual([PG_FIRST_NAME, PG_SECOND_NAME]);
            expect(await database.runs()).toEqual(['first', 'second']);
        });

        it('Should fail at the lock timeout when a table it alters is locked, and apply nothing', async () => {
            expect.assertions(4);
            await migrator(TestMigrations.PG_FIRST).up();
            const holder = await database.connect();
            const engine = migrator(TestMigrations.PG_ALL, { lockTimeoutMs: 200 });
            const seen = recording(engine);

            try {
                await holder.query('BEGIN');
                await holder.query('LOCK TABLE runs IN ACCESS EXCLUSIVE MODE');

                await expect(engine.up()).rejects.toThrow(/lock timeout/);
                expect(seen).toEqual([{ type: MigrationEventType.RunFailed, error: expect.any(Error), durationMs: expect.any(Number) }]);
            } finally {
                await holder.query('ROLLBACK');
                await holder.end();
            }

            expect(await database.recorded()).toEqual([PG_FIRST_NAME]);
            expect(await database.runs()).toEqual(['first']);
        });

        it('Should fail the run when the server ends the connection during a migration', async () => {
            expect.assertions(3);
            const engine = migrator(TestMigrations.PG_DISCONNECT);
            const seen = recording(engine);

            await expect(engine.up()).rejects.toThrow('terminating connection due to administrator command');

            expect(seen).toEqual([{
                type: MigrationEventType.RunFailed,
                error: expect.objectContaining({ message: 'terminating connection due to administrator command' }),
                durationMs: expect.any(Number)
            }]);
            expect(await database.recorded()).toEqual([]);
        });

        it('Should refuse a migration whose name sorts before an applied one', async () => {
            expect.assertions(2);
            await migrator(TestMigrations.PG_ALL).up();

            await expect(migrator(TestMigrations.PG_LATE).up()).rejects.toThrow(TestMigrations.PG_LATE_NAME);
            expect(await database.runs()).toEqual(['first', 'second']);
        });
    });

    describe('verify', () => {
        it('Should accept a database that is ahead, naming what this release does not know', async () => {
            expect.assertions(1);
            await migrator(TestMigrations.PG_ALL).up();

            expect(await migrator(TestMigrations.PG_FIRST).verify()).toEqual({ applied: [PG_FIRST_NAME, PG_SECOND_NAME], ahead: [PG_SECOND_NAME] });
        });

        it('Should refuse a database that is behind, naming what is pending', async () => {
            expect.assertions(2);
            await migrator(TestMigrations.PG_FIRST).up();

            const verifying = migrator(TestMigrations.PG_ALL).verify();

            await expect(verifying).rejects.toBeInstanceOf(MigrationsBehindError);
            await expect(verifying).rejects.toMatchObject({ pending: [PG_SECOND_NAME] });
        });

        it('Should refuse a migration whose name sorts before an applied one', async () => {
            expect.assertions(1);
            await migrator(TestMigrations.PG_ALL).up();

            await expect(migrator(TestMigrations.PG_LATE).verify()).rejects.toBeInstanceOf(MigrationOrderError);
        });

        it('Should report every migration pending on a database nothing has migrated', async () => {
            expect.assertions(1);

            expect(await migrator(TestMigrations.PG_ALL).pending()).toEqual([PG_FIRST_NAME, PG_SECOND_NAME]);
        });
    });
});
