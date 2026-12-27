import path from 'node:path';
import { Logger } from '@radoslavirha/tsed-logger';
import { MongoMigrator } from '@radoslavirha/tsed-migrations/mongodb';
import { MongooseService } from '@tsed/mongoose';
import { PlatformTest } from '@tsed/platform-http/testing';
import { TestContainersMongo } from '@tsed/testcontainers-mongo';
import type { mongo } from 'mongoose';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MongoMigrationsService } from '../services/MongoMigrationsService.js';
import { MigrateCommand } from './MigrateCommand.js';

const BASELINE = '2026.12.07T00.00.00.baseline';

describe('MigrateCommand', () => {
    describe('with MongoDB', () => {
        let command: MigrateCommand;
        let db: mongo.Db;

        // A fresh database per test. Only the command is registered here, not the boot step, so
        // nothing applies the migrations before the command does.
        beforeEach(() => TestContainersMongo.create());
        beforeEach(() => {
            command = PlatformTest.get<MigrateCommand>(MigrateCommand);
            db = PlatformTest.get<MongooseService>(MongooseService).get()!.db!;
        });
        afterEach(() => TestContainersMongo.reset());

        it('up applies the baseline, then creates the declared indexes', async () => {
            expect.assertions(3);

            await expect(command.up()).resolves.toEqual({ applied: [BASELINE] });

            expect((await db.collection('migrations').find().toArray()).map((record) => record.migrationName)).toEqual([BASELINE]);
            expect((await db.collection('qr_codes').indexes()).map((index) => index.name)).toEqual(
                expect.arrayContaining(['slug_1', 'type_1', 'active_1'])
            );
        });

        it('a second up applies nothing', async () => {
            expect.assertions(3);
            const info = vi.spyOn(PlatformTest.get<Logger>(Logger), 'info');
            await command.up();

            await expect(command.up()).resolves.toEqual({ applied: [] });

            expect(info).toHaveBeenLastCalledWith('No pending migrations.', expect.objectContaining({ event: 'DB_MIGRATION', migrations: [] }));
            expect(await db.collection('migrations').countDocuments()).toBe(1);
        });

        it('up without a migrations folder applies nothing and warns with the folder', async () => {
            expect.assertions(2);
            const directory = path.join(MongoMigrationsService.DIRECTORY, 'missing');
            vi.spyOn(PlatformTest.get<MongoMigrationsService>(MongoMigrationsService), 'createMigrator')
                .mockImplementation((events) => new MongoMigrator({ db, directory, events }));
            const warn = vi.spyOn(PlatformTest.get<Logger>(Logger), 'warn');

            await expect(command.up()).resolves.toEqual({ applied: [] });

            expect(warn).toHaveBeenCalledWith('The migrations folder does not exist; read as holding none.', { event: 'DB_MIGRATION', directory });
        });
    });

    describe('without MongoDB', () => {
        beforeEach(() => PlatformTest.create());
        afterEach(() => PlatformTest.reset());

        // Without a connection the models wait forever on one that never opens; the command must
        // fail instead.
        it('up fails, saying MongoDB is not connected', async () => {
            expect.assertions(1);

            await expect(PlatformTest.get<MigrateCommand>(MigrateCommand).up()).rejects.toThrow(/MongoDB is not connected/);
        });
    });
});
