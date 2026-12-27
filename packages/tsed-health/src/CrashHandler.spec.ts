import { afterEach, describe, expect, it, vi } from 'vitest';
import { CrashHandler } from './CrashHandler.js';

describe('CrashHandler', () => {
    const create = (stop: () => Promise<void> | void = vi.fn()) => {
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

        return { handler: new CrashHandler({ platform, logger, onStopped }), logger, order };
    };

    afterEach(() => {
        vi.restoreAllMocks();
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
