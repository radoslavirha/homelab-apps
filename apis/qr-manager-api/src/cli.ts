import { parseArgs } from 'node:util';
import { openTelemetry } from '@radoslavirha/otel';
import { Logger } from '@radoslavirha/tsed-logger';
import { inject, injector } from '@tsed/di';
// Registers the mongoose module and its connection provider, which `load()` resolves first.
import '@tsed/mongoose';
import { CommandInjectorLogger } from './commands/CommandInjectorLogger.js';
import { MigrateCommand } from './commands/MigrateCommand.js';
import { ConfigService } from './services/ConfigService.js';
import { MongooseSettingsFactory } from './services/MongooseSettingsFactory.js';
import './providers/LoggerProvider.js';

/**
 * Command entry point, run by the migration Job: `node dist/cli.js migrate up`.
 *
 * It must not import `Server.ts`, `index.ts`, controllers or `providers/index.ts`: those pull in
 * the HTTP platform, and a command needs DI, the logger and MongoDB only (enforced by
 * `cli.spec.ts`). Nor `providers/MigrationsProvider.ts`: `load()` would run its `$onInit`, which in
 * `VERIFY` mode refuses to start while migrations are pending.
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
        // `@tsed/mongoose` ends a failed connection with a bare `process.exit()`, which exits with
        // this code. Every other path returns its own code to the `process.exit` below.
        process.exitCode = 1;
        // Before `load()`, so no Ts.ED service logs through `console`: the mongoose module logs the
        // connection options, password included, at debug level.
        injector().logger = new CommandInjectorLogger(inject(Logger));

        // When MongoDB is disabled nothing connects, and `MigrateCommand` fails saying so.
        // `autoIndex: false`: the command builds the indexes itself, awaited; `autoIndex` builds
        // them in the background, racing the process exit.
        injector().settings.set('mongoose', MongooseSettingsFactory.create(inject(ConfigService).config.mongodb, { autoIndex: false }));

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
