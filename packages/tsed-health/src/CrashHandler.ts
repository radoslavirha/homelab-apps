import { inspect } from 'node:util';
import type { StoppablePlatform } from './createShutdownHandler.js';

/** What a crash needs of the app's logger. */
export interface CrashLogger {
    error(message: string, details: Record<string, unknown>): unknown;
}

export interface CrashHandlerOptions {
    readonly platform: StoppablePlatform;
    readonly logger: CrashLogger;
    /**
     * Runs after the platform has stopped, also when the stop failed, for flushing telemetry: the
     * crash's own spans and logs are still in the batch queues.
     */
    readonly onStopped?: () => Promise<void> | void;
    /**
     * Ends the process when the stop and `onStopped` take longer than this together. Defaults to
     * 10 s and cannot be switched off: a crashed process that hangs serves nobody and is not
     * restarted.
     */
    readonly deadlineMs?: number;
}

export type CrashEvent = 'uncaughtException' | 'unhandledRejection';

/**
 * Logs what crashed the process, stops the platform, runs `onStopped` and ends the process with
 * exit code 1.
 *
 * Only the first crash does that. Whatever crashes while the process goes down is logged and starts
 * nothing: a stop that rejects would otherwise be the next unhandled rejection, call the handler
 * again, and never end.
 *
 * Anything can be thrown, not only an `Error`: `Promise.reject()` arrives here as `undefined`.
 * Reading `.message` of that throws inside the handler, and the log then holds the handler's own
 * `TypeError` instead of the crash.
 *
 * ```ts
 * new CrashHandler({ platform, logger, onStopped: () => openTelemetry.shutdown() }).register();
 * ```
 */
export class CrashHandler {
    private static readonly EVENTS: readonly CrashEvent[] = ['uncaughtException', 'unhandledRejection'];
    private static readonly DEFAULT_DEADLINE_MS = 10_000;

    private crashed = false;

    public constructor(private readonly options: CrashHandlerOptions) {}

    public register(): void {
        CrashHandler.EVENTS.forEach((event) => process.on(event, (reason: unknown) => this.handle(event, reason)));
    }

    public async handle(event: CrashEvent, reason: unknown): Promise<void> {
        this.log(`SERVER_${event.toUpperCase()}`, 'Crashed', reason);

        if (this.crashed) {
            return;
        }
        this.crashed = true;

        // For a process that ends on its own, because nothing is left in the event loop.
        process.exitCode = 1;

        const { platform, onStopped, deadlineMs = CrashHandler.DEFAULT_DEADLINE_MS } = this.options;
        const deadline = setTimeout(() => this.exceed(deadlineMs), deadlineMs);
        deadline.unref();

        await this.run('SERVER_CRASH_STOP_FAILED', 'Stopping the platform failed', () => platform.stop());
        await this.run('SERVER_CRASH_ON_STOPPED_FAILED', 'Running onStopped failed', () => onStopped?.());

        clearTimeout(deadline);
        process.exit(1);
    }

    private exceed(deadlineMs: number): void {
        this.write('Stopping after a crash exceeded its deadline, exiting.', { event: 'SERVER_CRASH_TIMEOUT', deadlineMs });
        process.exit(1);
    }

    /** One step on the way down. A failed one is logged, so that the next one still runs. */
    private async run(event: string, failure: string, step: () => unknown): Promise<void> {
        try {
            await step();
        } catch (error) {
            this.log(event, failure, error);
        }
    }

    private log(event: string, what: string, reason: unknown): void {
        if (reason instanceof Error) {
            this.write(reason.message, { event, stack: reason.stack });

            return;
        }

        // Depth 0: a thrown object can hold a whole request, credentials included.
        this.write(`${what} with a value that is not an Error: ${inspect(reason, { depth: 0 })}`, { event });
    }

    private write(message: string, details: Record<string, unknown>): void {
        try {
            this.options.logger.error(message, details);
        } catch {
            // Nowhere left to say it, and thrown from here it would arrive as the next crash.
        }
    }
}
