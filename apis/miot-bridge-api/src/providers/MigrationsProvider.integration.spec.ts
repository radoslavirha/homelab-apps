import { Logger } from '@radoslavirha/tsed-logger';
import { MigrationMode } from '@radoslavirha/tsed-migrations';
import { MongooseService } from '@tsed/mongoose';
import { PlatformTest } from '@tsed/platform-http/testing';
import { TestContainersMongo } from '@tsed/testcontainers-mongo';
import type { mongo } from 'mongoose';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConfigService } from '../services/ConfigService.js';
import { MigrationsProvider } from './MigrationsProvider.js';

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

        it('APPLY (the default) boots, with no migration to record', async () => {
            expect.assertions(2);

            expect(PlatformTest.get<ConfigService>(ConfigService).config.migrations.mode).toBe(MigrationMode.Apply);
            expect(await db.collection('migrations').countDocuments()).toBe(0);
        });

        it('VERIFY boots when no migration is pending', async () => {
            expect.assertions(1);

            await expect(boot(MigrationMode.Verify)).resolves.toBeInstanceOf(MigrationsProvider);
        });
    });

    describe('without MongoDB', () => {
        afterEach(() => PlatformTest.reset());

        // Unit specs boot the platform with no connection; the boot step must not hang them.
        it('skips at boot, with a warning', async () => {
            expect.assertions(1);
            const warn = vi.spyOn(Logger.prototype, 'warn');

            await PlatformTest.create();
            PlatformTest.get<MigrationsProvider>(MigrationsProvider);

            expect(warn).toHaveBeenCalledWith('MongoDB is not connected; migrations skipped.', { event: 'DB_MIGRATION' });
        });
    });
});
