import { Logger } from '@radoslavirha/tsed-logger';
import { injector } from '@tsed/di';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TestMigrateCommand } from '../test/TestMigrateCommand.js';
import { CommandInjectorLogger } from './CommandInjectorLogger.js';
import { MigrationCommandRunner } from './MigrationCommandRunner.js';

describe('MigrationCommandRunner', () => {
    beforeEach(() => PlatformTest.create());
    beforeEach(() => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);
    });
    afterEach(() => {
        vi.restoreAllMocks();
        // The runner sets it for the process; a test run must not exit 1 because of it.
        process.exitCode = undefined;
    });
    afterEach(() => PlatformTest.reset());

    describe('usage', () => {
        it.each([
            [[]],
            [['migrate']],
            [['migrate', 'down']],
            [['migrate', 'up', 'now']],
            [['migrate', 'up', '--force']]
        ])('Should exit 2, printing the usage, on %j', async (args) => {
            expect.assertions(3);
            const up = vi.spyOn(TestMigrateCommand.prototype, 'up');

            const exitCode = await new MigrationCommandRunner({ command: TestMigrateCommand }).run(args);

            expect(exitCode).toBe(MigrationCommandRunner.EXIT_USAGE);
            expect(console.error).toHaveBeenCalledWith(expect.stringContaining(MigrationCommandRunner.USAGE));
            expect(up).not.toHaveBeenCalled();
        });
    });

    describe('migrate up', () => {
        it('Should swap the injector logger, run the hooks and the command in order, and exit 0', async () => {
            expect.assertions(4);
            const calls: string[] = [];
            let logger: unknown;
            vi.spyOn(TestMigrateCommand.prototype, 'up').mockImplementation(() => {
                calls.push('up');

                return Promise.resolve();
            });
            const runner = new MigrationCommandRunner({
                command: TestMigrateCommand,
                beforeLoad: () => {
                    logger = injector().logger;
                    calls.push('beforeLoad');
                },
                shutdown: () => {
                    calls.push('shutdown');

                    return Promise.resolve();
                }
            });

            const exitCode = await runner.run(['migrate', 'up']);

            expect(exitCode).toBe(MigrationCommandRunner.EXIT_OK);
            expect(calls).toEqual(['beforeLoad', 'up', 'shutdown']);
            expect(logger).toBeInstanceOf(CommandInjectorLogger);
            // Set for a failure that ends the process before `run()` returns.
            expect(process.exitCode).toBe(MigrationCommandRunner.EXIT_FAILED);
        });

        it('Should exit 1 and log the error once when the command fails, then still shut down', async () => {
            expect.assertions(3);
            vi.spyOn(TestMigrateCommand.prototype, 'up').mockRejectedValue(new Error('lock lost'));
            const error = vi.spyOn(Logger.prototype, 'error');
            const shutdown = vi.fn(() => Promise.resolve());

            const exitCode = await new MigrationCommandRunner({ command: TestMigrateCommand, shutdown }).run(['migrate', 'up']);

            expect(exitCode).toBe(MigrationCommandRunner.EXIT_FAILED);
            expect(error).toHaveBeenCalledExactlyOnceWith('Command failed.', expect.objectContaining({ event: 'DB_MIGRATION', error: 'lock lost' }));
            expect(shutdown).toHaveBeenCalledOnce();
        });

        it('Should exit 1 without running the command when the pre-load hook fails', async () => {
            expect.assertions(2);
            const up = vi.spyOn(TestMigrateCommand.prototype, 'up');

            const exitCode = await new MigrationCommandRunner({
                command: TestMigrateCommand,
                beforeLoad: () => {
                    throw new Error('MongoDB is disabled');
                }
            }).run(['migrate', 'up']);

            expect(exitCode).toBe(MigrationCommandRunner.EXIT_FAILED);
            expect(up).not.toHaveBeenCalled();
        });

        it('Should print the failure when no logger can be resolved', async () => {
            expect.assertions(2);
            vi.spyOn(TestMigrateCommand.prototype, 'up').mockRejectedValue('not an error');
            vi.spyOn(Logger.prototype, 'error').mockImplementation(() => {
                throw new Error('no logger');
            });

            const exitCode = await new MigrationCommandRunner({ command: TestMigrateCommand }).run(['migrate', 'up']);

            expect(exitCode).toBe(MigrationCommandRunner.EXIT_FAILED);
            expect(console.error).toHaveBeenCalledWith('Command failed.', expect.objectContaining({ message: 'not an error' }));
        });

        it('Should keep the exit code when the shutdown hook fails', async () => {
            expect.assertions(2);

            const exitCode = await new MigrationCommandRunner({
                command: TestMigrateCommand,
                shutdown: () => Promise.reject(new Error('exporter down'))
            }).run(['migrate', 'up']);

            expect(exitCode).toBe(MigrationCommandRunner.EXIT_OK);
            expect(console.error).toHaveBeenCalledWith('Shutdown hook failed.', expect.any(Error));
        });

        it('Should keep the exit code when the injector fails to tear down', async () => {
            expect.assertions(2);
            vi.spyOn(injector(), 'destroy').mockRejectedValueOnce(new Error('pool busy'));

            const exitCode = await new MigrationCommandRunner({ command: TestMigrateCommand }).run(['migrate', 'up']);

            expect(exitCode).toBe(MigrationCommandRunner.EXIT_OK);
            expect(console.error).toHaveBeenCalledWith('DI cleanup failed.', expect.any(Error));
        });
    });
});
