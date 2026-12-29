import { Logger } from '@radoslavirha/tsed-logger';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';
import type { MigrationEvent } from '../core/MigrationEvent.js';
import { MigrationEvents } from '../core/MigrationEvents.js';
import { MigrationEventType } from '../core/MigrationEventType.enum.js';
import type { Migrator } from '../core/Migrator.js';
import type { Reconciler } from '../core/Reconciler.js';
import { MigrationApplier } from './MigrationApplier.js';

describe('MigrationApplier', () => {
    let logger: Logger;
    let info: Mock;
    let warn: Mock;
    let error: Mock;

    const migrator = (applied: string[], emitted: MigrationEvent[] = []): Migrator => {
        const events = new MigrationEvents();

        return {
            events,
            up: vi.fn(() => {
                emitted.forEach((event) => events.emit(event));

                return Promise.resolve({ applied });
            }),
            pending: vi.fn(),
            verify: vi.fn()
        };
    };
    const reconciler = (name: string, apply = vi.fn(() => Promise.resolve())): Reconciler => ({ name, apply, check: vi.fn() });

    beforeEach(() => PlatformTest.create());
    beforeEach(() => {
        logger = PlatformTest.get<Logger>(Logger);
        info = vi.spyOn(logger, 'info').mockReturnThis() as unknown as Mock;
        warn = vi.spyOn(logger, 'warn').mockReturnThis() as unknown as Mock;
        error = vi.spyOn(logger, 'error').mockReturnThis() as unknown as Mock;
    });
    afterEach(() => PlatformTest.reset());

    it('Should apply the migrations, then the reconcilers in order, and log each step', async () => {
        expect.assertions(4);
        const engine = migrator(['a'], [
            { type: MigrationEventType.RunStarted, pending: ['a'] },
            { type: MigrationEventType.MigrationApplied, name: 'a', durationMs: 5 },
            { type: MigrationEventType.RunFinished, applied: ['a'], durationMs: 6 }
        ]);
        const first = reconciler('first');
        const second = reconciler('second');

        await expect(new MigrationApplier(logger, engine, [first, second]).apply()).resolves.toEqual({ applied: ['a'] });

        expect(engine.up).toHaveBeenCalledBefore(first.apply as Mock);
        expect(first.apply).toHaveBeenCalledBefore(second.apply as Mock);
        expect(info.mock.calls).toEqual([
            ['Applying migrations.', { event: 'DB_MIGRATION', pending: ['a'] }],
            ['Migration applied.', { event: 'DB_MIGRATION', migration: 'a', durationMs: 5 }],
            ['Migrations applied.', { event: 'DB_MIGRATION', migrations: ['a'], reconciled: ['first', 'second'] }]
        ]);
    });

    it('Should log one line when nothing is pending', async () => {
        expect.assertions(1);

        await new MigrationApplier(logger, migrator([], [{ type: MigrationEventType.RunStarted, pending: [] }])).apply();

        expect(info.mock.calls).toEqual([['No pending migrations.', { event: 'DB_MIGRATION', migrations: [], reconciled: [] }]]);
    });

    it('Should warn about a missing folder', async () => {
        expect.assertions(1);

        await new MigrationApplier(logger, migrator([], [{ type: MigrationEventType.FolderMissing, directory: '/missing' }])).apply();

        expect(warn.mock.calls).toEqual([
            ['The migrations folder does not exist; read as holding none.', { event: 'DB_MIGRATION', directory: '/missing' }]
        ]);
    });

    it('Should run no reconciler after a failed run, and rethrow without a log line', async () => {
        expect.assertions(4);
        const failure = new Error('failed');
        const engine = migrator([]);
        const never = reconciler('never');
        vi.mocked(engine.up).mockImplementation(() => {
            engine.events.emit({ type: MigrationEventType.RunFailed, error: failure, durationMs: 1 });

            return Promise.reject(failure);
        });

        await expect(new MigrationApplier(logger, engine, [never]).apply()).rejects.toBe(failure);

        expect(never.apply).not.toHaveBeenCalled();
        expect(info).not.toHaveBeenCalled();
        expect(error).not.toHaveBeenCalled();
    });

    it('Should stop at the first reconciler that fails', async () => {
        expect.assertions(2);
        const failure = new Error('failed');
        const never = reconciler('never');

        await expect(new MigrationApplier(logger, migrator([]), [reconciler('failing', vi.fn(() => Promise.reject(failure))), never]).apply())
            .rejects.toBe(failure);

        expect(never.apply).not.toHaveBeenCalled();
    });

    it('Should stop listening to the engine once it is done', async () => {
        expect.assertions(1);
        const engine = migrator([]);

        await new MigrationApplier(logger, engine).apply();
        engine.events.emit({ type: MigrationEventType.FolderMissing, directory: '/missing' });

        expect(warn).not.toHaveBeenCalled();
    });
});
