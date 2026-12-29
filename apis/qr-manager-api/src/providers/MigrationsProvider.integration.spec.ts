import path from 'node:path';
import { Logger } from '@radoslavirha/tsed-logger';
import { MigrationMode, MigrationsBehindError } from '@radoslavirha/tsed-migrations';
import { MongoMigrator } from '@radoslavirha/tsed-migrations/mongodb';
import { MongooseService } from '@tsed/mongoose';
import { PlatformTest } from '@tsed/platform-http/testing';
import { TestContainersMongo } from '@tsed/testcontainers-mongo';
import type { mongo } from 'mongoose';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfigService } from '../services/ConfigService.js';
import { MongoMigrationsService } from '../services/MongoMigrationsService.js';
import { MigrationsProvider } from './MigrationsProvider.js';

const BASELINE = '2026.12.07T00.00.00.baseline';

/** Builds a second boot step with the given mode; `PlatformTest.invoke` runs its `$onInit`, as the platform does at boot. */
const boot = (mode: MigrationMode): Promise<MigrationsProvider> => {
    const configService = PlatformTest.get<ConfigService>(ConfigService);
    const config = { ...configService.config, migrations: { mode } };

    return PlatformTest.invoke<MigrationsProvider>(MigrationsProvider, [{ token: ConfigService, use: { config } }]);
};

describe('MigrationsProvider', () => {
    describe('with MongoDB', () => {
        let db: mongo.Db;

        // Creating the platform builds the provider and runs its `$onInit` in the default mode, APPLY.
        beforeEach(() => TestContainersMongo.create());
        beforeEach(() => {
            db = PlatformTest.get<MongooseService>(MongooseService).get()!.db!;
        });
        afterEach(() => TestContainersMongo.reset());

        it('APPLY (the default) applies the migrations at boot, then creates the declared indexes', async () => {
            expect.assertions(2);

            expect((await db.collection('migrations').find().toArray()).map((record) => record.migrationName)).toEqual([BASELINE]);
            expect((await db.collection('qr_codes').indexes()).map((index) => index.name)).toEqual(
                expect.arrayContaining(['slug_1', 'type_1', 'active_1'])
            );
        });

        it('VERIFY refuses to boot while a migration is pending, and applies nothing', async () => {
            expect.assertions(3);
            await db.collection('migrations').deleteMany({});

            const booting = boot(MigrationMode.Verify);

            await expect(booting).rejects.toBeInstanceOf(MigrationsBehindError);
            await expect(booting).rejects.toMatchObject({ pending: [BASELINE] });
            expect(await db.collection('migrations').countDocuments()).toBe(0);
        });

        it('VERIFY boots when every migration is applied', async () => {
            expect.assertions(1);

            await expect(boot(MigrationMode.Verify)).resolves.toBeInstanceOf(MigrationsProvider);
        });

        it('VERIFY boots without a migrations folder, and warns with the folder', async () => {
            expect.assertions(2);
            const directory = path.join(MongoMigrationsService.DIRECTORY, 'missing');
            vi.spyOn(PlatformTest.get<MongoMigrationsService>(MongoMigrationsService), 'createMigrator')
                .mockImplementation(() => new MongoMigrator({ db, directory }));
            const warn = vi.spyOn(PlatformTest.get<Logger>(Logger), 'warn');

            await expect(boot(MigrationMode.Verify)).resolves.toBeInstanceOf(MigrationsProvider);

            expect(warn).toHaveBeenCalledExactlyOnceWith('The migrations folder does not exist; read as holding none.', { event: 'DB_MIGRATION', directory });
        });
    });

    describe('without MongoDB', () => {
        afterEach(() => PlatformTest.reset());

        // The HTTP tests boot the server with no connection; the boot step must not hang them.
        it('skips at boot, with a warning', async () => {
            expect.assertions(1);
            const warn = vi.spyOn(Logger.prototype, 'warn');

            await PlatformTest.create();
            PlatformTest.get<MigrationsProvider>(MigrationsProvider);

            expect(warn).toHaveBeenCalledWith('MongoDB is not connected; migrations skipped.', { event: 'DB_MIGRATION' });
        });
    });
});
