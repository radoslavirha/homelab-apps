import { Logger } from '@radoslavirha/tsed-logger';
import { PlatformTest } from '@tsed/platform-http/testing';
import { Schema } from 'mongoose';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MigrationMode } from '../core/MigrationMode.enum.js';
import { MigrationsBehindError } from '../core/MigrationsBehindError.js';
import { MongoMigrator } from '../mongodb/MongoMigrator.js';
import { TestDatabase } from '../test/TestDatabase.js';
import { TestMigrations } from '../test/TestMigrations.js';
import { TestMigrationsBootStep } from '../test/TestMigrationsBootStep.js';

const { SECOND_NAME } = TestMigrations;

describe('MigrationsBootStep (real MongoDB)', () => {
    let database: TestDatabase;

    beforeEach(() => PlatformTest.create());
    beforeEach(async () => {
        database = await TestDatabase.open();
    });
    afterEach(() => database.close());
    afterEach(() => PlatformTest.reset());

    // `PlatformTest.invoke` builds the provider and runs its `$onInit`, as the platform does at boot.
    const boot = (mode: MigrationMode, directory: string, models: TestDatabase['connection']['models'][string][] = []): Promise<TestMigrationsBootStep> => {
        TestMigrationsBootStep.configure({ config: { mode }, database, directory, models });

        return PlatformTest.invoke<TestMigrationsBootStep>(TestMigrationsBootStep);
    };

    describe('APPLY', () => {
        it('Should apply the migrations, then create the declared indexes', async () => {
            expect.assertions(3);
            const things = database.connection.model('Thing', new Schema({ slug: { type: String, unique: true } }));

            await boot(MigrationMode.Apply, TestMigrations.ALL, [things]);

            expect(await database.runs()).toEqual(['first', 'second']);
            expect(await things.diffIndexes()).toEqual({ toDrop: [], toCreate: [] });
            expect((await things.collection.indexes()).map((index) => index.name)).toContain('slug_1');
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
    });

});
