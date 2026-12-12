import { openTelemetry } from '@radoslavirha/otel';
import { MigrationCommandRunner } from '@radoslavirha/tsed-migrations';
import { inject, injector } from '@tsed/di';
// Registers the mongoose module and its connection provider, which `load()` resolves first.
import '@tsed/mongoose';
import { MigrateCommand } from './commands/MigrateCommand.js';
import { ConfigService } from './services/ConfigService.js';
import { MongooseSettingsFactory } from './services/MongooseSettingsFactory.js';
import './providers/CommandLoggerProvider.js';

/**
 * Command entry point, run by the migration Job: `node dist/cli.js migrate up`. Argument parsing,
 * exit codes, the logger swap and teardown are `MigrationCommandRunner`'s.
 *
 * It must not import `Server.ts`, `index.ts`, controllers or `providers/index.ts`: those pull in
 * the HTTP platform, and a command needs DI, the logger and MongoDB only. Nor
 * `providers/MigrationsProvider.ts`: `load()` would run its `$onInit`, which in `VERIFY` mode
 * refuses to start while migrations are pending. Nor the HTTP `LoggerProvider` and the auth
 * provider. `cli.spec.ts` enforces all of it.
 */
const runner = new MigrationCommandRunner({
    command: MigrateCommand,
    // `autoIndex: false`: a command must not start index builds in the background, racing the
    // process exit. The server, which connects with `autoIndex`, builds them.
    beforeLoad: () => {
        injector().settings.set('mongoose', MongooseSettingsFactory.create(inject(ConfigService).config.mongodb, { autoIndex: false }));
    },
    shutdown: () => openTelemetry.shutdown()
});

process.exit(await runner.run(process.argv.slice(2)));
