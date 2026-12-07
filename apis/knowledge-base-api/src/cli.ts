import { parseArgs } from 'node:util';
import { openTelemetry } from '@radoslavirha/otel';
import { Logger } from '@radoslavirha/tsed-logger';
import { inject, injector } from '@tsed/di';
import { CommandInjectorLogger } from './commands/CommandInjectorLogger.js';
import { MigrateCommand } from './commands/MigrateCommand.js';
// The logger names the caller through `@radoslavirha/tsed-auth`'s `PrincipalService`; importing that
// package registers `AuthenticationService`, which `load()` builds and which has no configuration
// without this override. Nothing in the command authenticates.
import './providers/AuthProvider.js';
import './providers/LoggerProvider.js';

/**
 * Command entry point, run by the migration Job: `node dist/cli.js migrate up`.
 *
 * It must not import `Server.ts`, `index.ts`, controllers or `providers/index.ts`: those pull in
 * the HTTP platform, and a command needs DI, the logger and PostgreSQL only. Nor
 * `providers/MigrationsProvider.ts`: `load()` would run its `$onInit`, which in `VERIFY` mode
 * refuses to start while migrations are pending. Nor `storage/postgres/PostgresService.ts`: the
 * migration session is a client of its own, and the command needs no pool. `cli.spec.ts` enforces
 * all of it.
 * Exit codes: 0 done, 1 the command failed, 2 usage error.
 */
const USAGE = 'Usage: cli.js migrate up';

async function run(): Promise<number> {
    let positionals: string[];
    try {
        ({ positionals } = parseArgs({ args: process.argv.slice(2), options: {}, allowPositionals: true, strict: true }));
    } catch (error) {
        console.error(`${(error as Error).message}\n${USAGE}`);
        return 2;
    }

    if (positionals.length !== 2 || positionals[0] !== 'migrate' || positionals[1] !== 'up') {
        console.error(`Unknown command: ${positionals.join(' ')}\n${USAGE}`);
        return 2;
    }

    let exitCode = 0;
    try {
        // A failure that ends the process without reaching the `process.exit` below still exits
        // with this code, so the Job never reports a failed run as a success.
        process.exitCode = 1;
        // Before `load()`, so no Ts.ED service logs through `console`.
        injector().logger = new CommandInjectorLogger(inject(Logger));

        await injector().load();
        await inject(MigrateCommand).up();
    } catch (error) {
        exitCode = 1;
        const err = error instanceof Error ? error : new Error(String(error));
        try {
            inject(Logger).error('Command failed.', { event: 'DB_MIGRATION', error: err.message, stack: err.stack });
        } catch {
            // DI did not load (config failed to parse), so there is no logger to ask for.
            console.error('Command failed.', err);
        }
    }

    try {
        await injector().destroy();
    } catch (error) {
        console.error('DI cleanup failed.', error);
    }
    try {
        await openTelemetry.shutdown();
    } catch (error) {
        console.error('Telemetry flush failed.', error);
    }

    return exitCode;
}

process.exit(await run());
