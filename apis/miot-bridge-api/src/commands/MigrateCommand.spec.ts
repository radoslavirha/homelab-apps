import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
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

const MIGRATION = '2026.12.08T00.00.00.probe';

describe('MigrateCommand', () => {
    describe('with MongoDB', () => {
        let command: MigrateCommand;
        let db: mongo.Db;

        // A fresh database per test. Only the command is registered here, not the boot step, so
        // nothing runs the migrations before the command does.
        beforeEach(() => TestContainersMongo.create());
        beforeEach(() => {
            command = PlatformTest.get<MigrateCommand>(MigrateCommand);
            db = PlatformTest.get<MongooseService>(MongooseService).get()!.db!;
        });
        afterEach(() => TestContainersMongo.reset());

        it('up applies nothing while src/migrations/mongo holds no migration, and says so', async () => {
            expect.assertions(3);
            const info = vi.spyOn(PlatformTest.get<Logger>(Logger), 'info');

            await expect(command.up()).resolves.toEqual({ applied: [] });

            expect(info).toHaveBeenLastCalledWith('No pending migrations.', { event: 'DB_MIGRATION', migrations: [], reconciled: [] });
            expect(await db.collection('migrations').countDocuments()).toBe(0);
        });

        // src/migrations/mongo is empty today; a migration in a temporary directory proves the
        // command runs one through this app's connection.
        it('up applies a pending migration, records it and logs it', async () => {
            expect.assertions(4);
            const directory = mkdtempSync(path.join(tmpdir(), 'miot-migrations-'));
            writeFileSync(
                path.join(directory, `${MIGRATION}.mjs`),
                'export const up = async ({ context: db }) => { await db.collection("probe").insertOne({ ok: 1 }); };'
            );
            vi.spyOn(PlatformTest.get<MongoMigrationsService>(MongoMigrationsService), 'createMigrator')
                .mockImplementation((events) => new MongoMigrator({ db, directory, events }));
            const info = vi.spyOn(PlatformTest.get<Logger>(Logger), 'info');

            await expect(command.up()).resolves.toEqual({ applied: [MIGRATION] });

            expect(await db.collection('probe').countDocuments()).toBe(1);
            expect(info).toHaveBeenCalledWith('Migration applied.', expect.objectContaining({ event: 'DB_MIGRATION', migration: MIGRATION }));
            expect(info).toHaveBeenLastCalledWith('Migrations applied.', { event: 'DB_MIGRATION', migrations: [MIGRATION], reconciled: [] });
        });
    });

    describe('without MongoDB', () => {
        beforeEach(() => PlatformTest.create());
        afterEach(() => PlatformTest.reset());

        // Without a connection a query waits forever on one that never opens; the command must
        // fail instead.
        it('up fails, saying MongoDB is not connected', async () => {
            expect.assertions(1);

            await expect(PlatformTest.get<MigrateCommand>(MigrateCommand).up()).rejects.toThrow(/MongoDB is not connected/);
        });
    });
});
