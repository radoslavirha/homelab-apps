import { parseArgs } from 'node:util';
import { Logger } from '@radoslavirha/tsed-logger';
import { CommonUtils } from '@radoslavirha/utils';
import { inject, injector, type TokenProvider } from '@tsed/di';
import { CommandInjectorLogger } from './CommandInjectorLogger.js';

/** The app's `migrate` command: a provider whose `up()` applies the migrations and reconcilers. */
export interface MigrateUpCommand {
    up(): Promise<unknown>;
}

export interface MigrationCommandRunnerOptions {
    /** The app's command provider. The runner resolves it after `load()` and calls `up()`. */
    command: TokenProvider<MigrateUpCommand>;
    /**
     * Runs after the injector logger swap, before `load()`: settings `load()` needs, such as
     * the mongoose connection. A throw fails the run (exit 1).
     */
    beforeLoad?: () => void;
    /**
     * Runs last, after the injector is destroyed, whatever the outcome: flush telemetry
     * (`openTelemetry.shutdown()`). A throw is printed and does not change the exit code.
     */
    shutdown?: () => Promise<void>;
}

/**
 * The command entry point of an app with a database, run by the migration Job:
 * `node dist/cli.js migrate up`. The app's `cli.ts` imports only what the command needs (its
 * command logger provider, the command, the database module), then:
 *
 * ```ts
 * const runner = new MigrationCommandRunner({ command: MigrateCommand, shutdown: () => openTelemetry.shutdown() });
 * process.exit(await runner.run(process.argv.slice(2)));
 * ```
 *
 * A class with options, not a DI provider: it runs around the injector (`load()`, `destroy()`),
 * so DI cannot build it. `run()` returns the exit code, and the app's entry point ends the
 * process with it.
 *
 * Exit codes: {@link EXIT_OK} done, {@link EXIT_FAILED} the command failed (startup included),
 * {@link EXIT_USAGE} usage error.
 */
export class MigrationCommandRunner {
    public static readonly EXIT_OK = 0;
    public static readonly EXIT_FAILED = 1;
    public static readonly EXIT_USAGE = 2;
    public static readonly USAGE = 'Usage: cli.js migrate up';

    private static readonly EVENT = 'DB_MIGRATION';

    public constructor(private readonly options: MigrationCommandRunnerOptions) {}

    /** `args` without the node binary and the script: `process.argv.slice(2)`. */
    public async run(args: string[]): Promise<number> {
        if (!this.isMigrateUp(args)) {
            return MigrationCommandRunner.EXIT_USAGE;
        }

        const exitCode = await this.execute();
        await this.teardown();

        return exitCode;
    }

    private isMigrateUp(args: string[]): boolean {
        let positionals: string[];
        try {
            ({ positionals } = parseArgs({ args, options: {}, allowPositionals: true, strict: true }));
        } catch (error) {
            console.error(`${(error as Error).message}\n${MigrationCommandRunner.USAGE}`);

            return false;
        }

        if (positionals.length !== 2 || positionals[0] !== 'migrate' || positionals[1] !== 'up') {
            console.error(`Unknown command: ${positionals.join(' ')}\n${MigrationCommandRunner.USAGE}`);

            return false;
        }

        return true;
    }

    private async execute(): Promise<number> {
        try {
            // A failure that ends the process without returning here still exits with this code,
            // so the Job never reports a failed run as a success. `@tsed/mongoose` ends a failed
            // connection with a bare `process.exit()`.
            process.exitCode = MigrationCommandRunner.EXIT_FAILED;
            // Before `load()`, so no Ts.ED service logs through `console`.
            injector().logger = new CommandInjectorLogger(inject(Logger));

            this.options.beforeLoad?.();

            await injector().load();
            await inject(this.options.command).up();

            return MigrationCommandRunner.EXIT_OK;
        } catch (error) {
            this.logFailure(error);

            return MigrationCommandRunner.EXIT_FAILED;
        }
    }

    private logFailure(error: unknown): void {
        const err = error instanceof Error ? error : new Error(String(error));
        try {
            inject(Logger).error('Command failed.', { event: MigrationCommandRunner.EVENT, error: err.message, stack: err.stack });
        } catch {
            // DI did not load (config failed to parse), so there is no logger to ask for.
            console.error('Command failed.', err);
        }
    }

    private async teardown(): Promise<void> {
        try {
            await injector().destroy();
        } catch (error) {
            console.error('DI cleanup failed.', error);
        }

        if (CommonUtils.isNil(this.options.shutdown)) {
            return;
        }
        try {
            await this.options.shutdown();
        } catch (error) {
            console.error('Shutdown hook failed.', error);
        }
    }
}
