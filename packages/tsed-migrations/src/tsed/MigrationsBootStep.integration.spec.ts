import path from 'node:path';
import { Logger } from '@radoslavirha/tsed-logger';
import { PlatformTest } from '@tsed/platform-http/testing';
import { Schema } from 'mongoose';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MigrationMode } from '../core/MigrationMode.enum.js';
import { MigrationsBehindError } from '../core/MigrationsBehindError.js';
import { ReconcileDriftError } from '../core/ReconcileDriftError.js';
import type { Reconciler } from '../core/Reconciler.js';
import { MongoMigrator } from '../mongodb/MongoMigrator.js';
import { TestDatabase } from '../test/TestDatabase.js';
import { TestMigrations } from '../test/TestMigrations.js';
import { TestMigrationsBootStep } from '../test/TestMigrationsBootStep.js';

const { FIRST_NAME, SECOND_NAME } = TestMigrations;

describe('MigrationsBootStep (real MongoDB)', () => {
    let database: TestDatabase;

    beforeEach(() => PlatformTest.create());
    beforeEach(async () => {
        database = await TestDatabase.open();
    });
    afterEach(() => database.close());
    afterEach(() => PlatformTest.reset());
    afterEach(() => vi.restoreAllMocks());

    // `PlatformTest.invoke` builds the provider and runs its `$onInit`, as the platform does at boot.
    const boot = (
        mode: MigrationMode,
        directory: string,
        models: TestDatabase['connection']['models'][string][] = [],
        reconcilers: Reconciler[] = []
    ): Promise<TestMigrationsBootStep> => {
        TestMigrationsBootStep.configure({ config: { mode }, database, directory, models, reconcilers });

        return PlatformTest.invoke<TestMigrationsBootStep>(TestMigrationsBootStep);
    };

    const thingModel = () =>
        database.connection.model('Thing', new Schema({ slug: { type: String, unique: true } }));

    describe('APPLY', () => {
        it('Should apply the migrations, then every reconciler, and check none', async () => {
            expect.assertions(6);
            const info = vi.spyOn(Logger.prototype, 'info');
            const things = thingModel();
            const other = { name: 'other', apply: vi.fn(() => Promise.resolve()), check: vi.fn(() => Promise.resolve([])) };

            await boot(MigrationMode.Apply, TestMigrations.ALL, [things], [other]);

            expect(await database.runs()).toEqual(['first', 'second']);
            expect(await things.diffIndexes()).toEqual({ toDrop: [], toCreate: [] });
            expect((await things.collection.indexes()).map((index) => index.name)).toContain('slug_1');
            expect(other.apply).toHaveBeenCalledOnce();
            expect(other.check).not.toHaveBeenCalled();
            expect(info).toHaveBeenLastCalledWith('Migrations applied.', {
                event: 'DB_MIGRATION',
                migrations: [FIRST_NAME, SECOND_NAME],
                reconciled: ['mongo-indexes', 'other']
            });
        });
    });

    describe('Missing migrations folder', () => {
        it.each([MigrationMode.Apply, MigrationMode.Verify])('Should boot with nothing applied, and warn once in %s', async (mode) => {
            expect.assertions(2);
            const warn = vi.spyOn(Logger.prototype, 'warn');
            const directory = path.join(TestMigrations.ALL, 'missing');

            await boot(mode, directory);

            expect(warn.mock.calls).toEqual([
                ['The migrations folder does not exist; read as holding none.', { event: 'DB_MIGRATION', directory }]
            ]);
            expect(await database.runs()).toEqual([]);
        });
    });

    describe('VERIFY', () => {
        it('Should refuse to boot when the database is behind, naming what is pending', async () => {
            expect.assertions(2);
            await new MongoMigrator({ db: database.db, directory: TestMigrations.FIRST }).up();

            const booting = boot(MigrationMode.Verify, TestMigrations.ALL);

            await expect(booting).rejects.toBeInstanceOf(MigrationsBehindError);
            await expect(booting).rejects.toMatchObject({ pending: [SECOND_NAME] });
        });

        it('Should boot when the database is ahead, and say so', async () => {
            expect.assertions(3);
            await new MongoMigrator({ db: database.db, directory: TestMigrations.ALL }).up();
            const info = vi.spyOn(Logger.prototype, 'info');

            await boot(MigrationMode.Verify, TestMigrations.FIRST);

            expect(info).toHaveBeenCalledWith(expect.stringContaining('ahead'), expect.objectContaining({ ahead: [SECOND_NAME] }));
            // VERIFY applies nothing.
            expect(await database.runs()).toEqual(['first', 'second']);
            expect(await new MongoMigrator({ db: database.db, directory: TestMigrations.ALL }).pending()).toEqual([]);
        });

        it('Should refuse to boot when a declared index is missing, naming it, and create nothing', async () => {
            expect.assertions(3);
            await new MongoMigrator({ db: database.db, directory: TestMigrations.ALL }).up();
            const things = thingModel();

            const booting = boot(MigrationMode.Verify, TestMigrations.ALL, [things]);

            await expect(booting).rejects.toBeInstanceOf(ReconcileDriftError);
            await expect(booting).rejects.toMatchObject({
                drift: { 'mongo-indexes': [{ subject: 'Thing', detail: expect.stringContaining('slug') }] }
            });
            expect((await things.diffIndexes()).toCreate).toEqual([{ slug: 1 }]);
        });

        it('Should boot when the database holds more than the reconcilers declare', async () => {
            expect.assertions(1);
            await new MongoMigrator({ db: database.db, directory: TestMigrations.ALL }).up();
            const things = thingModel();
            // The collection first, or MongoDB can lose the index: see `MongoIndexReconciler.apply()`.
            await things.init();
            await things.createIndexes();
            // An index a newer release declares.
            await things.collection.createIndex({ name: 1 });
            const info = vi.spyOn(Logger.prototype, 'info');

            await boot(MigrationMode.Verify, TestMigrations.ALL, [things]);

            expect(info).toHaveBeenCalledWith('Database verified.', expect.objectContaining({ reconcilers: ['mongo-indexes'] }));
        });
    });
});
