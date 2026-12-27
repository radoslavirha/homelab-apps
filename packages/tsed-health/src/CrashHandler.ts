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
     * Runs after the platform has stopped, for flushing telemetry: the crash's own spans and logs
     * are still in the batch queues.
     */
    readonly onStopped?: () => Promise<void> | void;
}

export type CrashEvent = 'uncaughtException' | 'unhandledRejection';

/**
 * Logs what crashed the process, stops the platform, then runs `onStopped`.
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

    public constructor(private readonly options: CrashHandlerOptions) {}

    public register(): void {
        CrashHandler.EVENTS.forEach((event) => process.on(event, (reason: unknown) => this.handle(event, reason)));
    }

    public async handle(event: CrashEvent, reason: unknown): Promise<void> {
        this.log(event, reason);

        await this.options.platform.stop();
        await this.options.onStopped?.();
    }

    private log(event: CrashEvent, reason: unknown): void {
        const name = `SERVER_${event.toUpperCase()}`;

        if (reason instanceof Error) {
            this.options.logger.error(reason.message, { event: name, stack: reason.stack });

            return;
        }

        // Depth 0: a thrown object can hold a whole request, credentials included.
        this.options.logger.error(`Crashed with a value that is not an Error: ${inspect(reason, { depth: 0 })}`, { event: name });
    }
}
