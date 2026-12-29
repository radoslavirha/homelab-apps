import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CrashHandler, type CrashHandlerOptions } from './CrashHandler.js';

describe('CrashHandler', () => {
    const exitCode = process.exitCode;
    const exit = vi.fn();

    const create = (stop: () => Promise<void> | void = vi.fn(), options: Partial<CrashHandlerOptions> = {}) => {
        const order: string[] = [];
        const logger = { error: vi.fn(() => order.push('log')) };
        const platform = {
            stop: async () => {
                await stop();
                order.push('stop');
            }
        };
        const onStopped = () => {
            order.push('stopped');
        };

        return { handler: new CrashHandler({ platform, logger, onStopped, ...options }), logger, order };
    };

    const events = (logger: { error: ReturnType<typeof vi.fn> }): unknown[] =>
        logger.error.mock.calls.map(([, details]) => (details as { event: string }).event);

    beforeEach(() => {
        exit.mockReset();
        vi.spyOn(process, 'exit').mockImplementation(exit as never);
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
        process.exitCode = exitCode;
    });

    describe('handle', () => {
        it('Should log the message and stack of an Error', async () => {
            expect.assertions(1);
            const { handler, logger } = create();
            const error = new Error('connection lost');

            await handler.handle('uncaughtException', error);

            expect(logger.error).toHaveBeenCalledExactlyOnceWith('connection lost', {
                event: 'SERVER_UNCAUGHTEXCEPTION',
                stack: error.stack
            });
        });

        // `Promise.reject()` and `throw null` are legal. Reading `.message` of them throws inside the
        // handler, and the log then holds that TypeError instead of the crash.
        it.each([
            { reason: undefined, text: 'undefined' },
            { reason: null, text: 'null' },
            { reason: 'plain text', text: "'plain text'" },
            { reason: { status: 503 }, text: '{ status: 503 }' }
        ])('Should say what was thrown when it is no Error: $text', async ({ reason, text }) => {
            expect.assertions(2);
            const { handler, logger, order } = create();

            await handler.handle('unhandledRejection', reason);

            expect(logger.error).toHaveBeenCalledExactlyOnceWith(`Crashed with a value that is not an Error: ${text}`, {
                event: 'SERVER_UNHANDLEDREJECTION'
            });
            expect(order).toEqual(['log', 'stop', 'stopped']);
        });

        it('Should keep nested content of a thrown object out of the log', async () => {
            expect.assertions(1);
            const { handler, logger } = create();

            await handler.handle('unhandledRejection', { headers: { authorization: 'Bearer secret' } });

            expect(JSON.stringify(logger.error.mock.calls)).not.toContain('secret');
        });

        it('Should log first, then stop the platform, then run onStopped', async () => {
            expect.assertions(1);
            const { handler, order } = create(() => new Promise((resolve) => setTimeout(resolve, 20)));

            await handler.handle('uncaughtException', new Error('connection lost'));

            expect(order).toEqual(['log', 'stop', 'stopped']);
        });

        it('Should work without onStopped', async () => {
            expect.assertions(1);
            const platform = { stop: vi.fn() };

            await new CrashHandler({ platform, logger: { error: vi.fn() } }).handle('uncaughtException', new Error('connection lost'));

            expect(platform.stop).toHaveBeenCalledOnce();
        });

        it('Should end the process with 1 once everything has run', async () => {
            expect.assertions(2);
            const { handler, order } = create();
            exit.mockImplementation(() => order.push('exit'));

            await handler.handle('uncaughtException', new Error('connection lost'));

            expect(order).toEqual(['log', 'stop', 'stopped', 'exit']);
            expect(exit).toHaveBeenCalledExactlyOnceWith(1);
        });

        // Node ends on its own when nothing is left in the event loop, and takes this code then.
        it('Should set the exit code before it stops the platform', async () => {
            expect.assertions(1);
            let codeAtStop: typeof process.exitCode;
            const { handler } = create(() => {
                codeAtStop = process.exitCode;
            });

            await handler.handle('uncaughtException', new Error('connection lost'));

            expect(codeAtStop).toBe(1);
        });

        it('Should log a failed stop, then still run onStopped and end the process', async () => {
            expect.assertions(3);
            const failure = new Error('client is closed');
            const { handler, logger, order } = create(() => Promise.reject(failure));

            await handler.handle('uncaughtException', new Error('connection lost'));

            expect(logger.error).toHaveBeenLastCalledWith('client is closed', {
                event: 'SERVER_CRASH_STOP_FAILED',
                stack: failure.stack
            });
            expect(order).toEqual(['log', 'log', 'stopped']);
            expect(exit).toHaveBeenCalledExactlyOnceWith(1);
        });

        it('Should log a failed onStopped and end the process', async () => {
            expect.assertions(2);
            const { handler, logger } = create(undefined, { onStopped: () => Promise.reject(undefined) });

            await handler.handle('uncaughtException', new Error('connection lost'));

            expect(logger.error).toHaveBeenLastCalledWith('Running onStopped failed with a value that is not an Error: undefined', {
                event: 'SERVER_CRASH_ON_STOPPED_FAILED'
            });
            expect(exit).toHaveBeenCalledExactlyOnceWith(1);
        });

        it('Should only log what crashes while the process goes down', async () => {
            expect.assertions(3);
            const stop = vi.fn();
            const { handler, logger } = create(stop);

            await Promise.all([
                handler.handle('unhandledRejection', new Error('first')),
                handler.handle('unhandledRejection', new Error('second')),
                handler.handle('uncaughtException', new Error('third'))
            ]);

            expect(events(logger)).toEqual(['SERVER_UNHANDLEDREJECTION', 'SERVER_UNHANDLEDREJECTION', 'SERVER_UNCAUGHTEXCEPTION']);
            expect(stop).toHaveBeenCalledOnce();
            expect(exit).toHaveBeenCalledOnce();
        });

        it.each([
            { step: 'the stop', options: {}, stop: () => new Promise<void>(() => undefined) },
            { step: 'onStopped', options: { onStopped: () => new Promise<void>(() => undefined) }, stop: undefined }
        ])('Should end the process at the deadline when $step hangs', async ({ options, stop }) => {
            expect.assertions(4);
            vi.useFakeTimers();
            const { handler, logger } = create(stop, options);

            void handler.handle('uncaughtException', new Error('connection lost'));
            await vi.advanceTimersByTimeAsync(9_999);

            expect(exit).not.toHaveBeenCalled();

            await vi.advanceTimersByTimeAsync(1);

            expect(exit).toHaveBeenCalledExactlyOnceWith(1);
            expect(logger.error).toHaveBeenCalledTimes(2);
            expect(logger.error).toHaveBeenLastCalledWith('Stopping after a crash exceeded its deadline, exiting.', {
                event: 'SERVER_CRASH_TIMEOUT',
                deadlineMs: 10_000
            });
        });

        it('Should take the deadline of the app', async () => {
            expect.assertions(1);
            vi.useFakeTimers();
            const { handler } = create(() => new Promise(() => undefined), { deadlineMs: 50 });

            void handler.handle('uncaughtException', new Error('connection lost'));
            await vi.advanceTimersByTimeAsync(50);

            expect(exit).toHaveBeenCalledExactlyOnceWith(1);
        });

        // Its error would otherwise be the next unhandled rejection, and arrive here again.
        it('Should stop and end the process although the logger throws', async () => {
            expect.assertions(2);
            const { handler, order } = create(undefined, {
                logger: {
                    error: () => {
                        throw new Error('transport closed');
                    }
                }
            });

            await expect(handler.handle('uncaughtException', new Error('connection lost'))).resolves.toBeUndefined();
            expect(order).toEqual(['stop', 'stopped']);
        });
    });

    describe('register', () => {
        it('Should handle uncaught exceptions and unhandled rejections', () => {
            expect.assertions(2);
            // Captured, not registered: Vitest listens to both events on the same process.
            const listeners = new Map<string | symbol, (reason: unknown) => unknown>();
            vi.spyOn(process, 'on').mockImplementation((event, listener) => {
                listeners.set(event, listener);

                return process;
            });
            const { handler } = create();
            const handle = vi.spyOn(handler, 'handle').mockResolvedValue();

            handler.register();
            listeners.forEach((listener, event) => listener(`reason of ${String(event)}`));

            expect([...listeners.keys()]).toEqual(['uncaughtException', 'unhandledRejection']);
            expect(handle.mock.calls).toEqual([
                ['uncaughtException', 'reason of uncaughtException'],
                ['unhandledRejection', 'reason of unhandledRejection']
            ]);
        });
    });
});
