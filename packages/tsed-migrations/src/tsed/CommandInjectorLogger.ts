import type { Logger } from '@radoslavirha/tsed-logger';
import { ObjectUtils, StringUtils } from '@radoslavirha/utils';
import type { DILogger } from '@tsed/di';

/**
 * The Ts.ED injector's own logger for a command, set as `injector().logger` before `load()` by
 * {@link MigrationCommandRunner}. Ts.ED services that inject `@tsed/logger`'s `Logger` get this
 * object.
 *
 * Without it the injector logs to `console`, in plain text beside the app's JSON lines, and
 * `@tsed/mongoose` writes the connection URL and options, user and password included, at debug
 * level. Here debug and trace are dropped, and info, warn and error go to the app's JSON logger.
 */
export class CommandInjectorLogger implements DILogger {
    private static readonly FALLBACK_MESSAGE = 'Ts.ED injector log line.';

    public constructor(private readonly logger: Logger) {}

    public info(...args: unknown[]): void {
        this.forward('info', args);
    }

    public warn(...args: unknown[]): void {
        this.forward('warn', args);
    }

    public error(...args: unknown[]): void {
        this.forward('error', args);
    }

    public debug(): void {
        // Dropped: this is where `@tsed/mongoose` logs the connection options.
    }

    public trace(): void {
        // Dropped with debug.
    }

    /** Ts.ED logs either a message string or one object (`{ event, message, … }`). */
    private forward(level: 'info' | 'warn' | 'error', args: unknown[]): void {
        const [first] = args;

        if (StringUtils.isString(first)) {
            this.logger[level](first);
        } else if (ObjectUtils.isPlainObject(first)) {
            const { message, ...meta } = first as Record<string, unknown>;
            this.logger[level](StringUtils.isString(message) ? message : CommandInjectorLogger.FALLBACK_MESSAGE, meta);
        } else {
            this.logger[level](CommandInjectorLogger.FALLBACK_MESSAGE);
        }
    }
}
