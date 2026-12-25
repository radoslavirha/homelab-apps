import { openTelemetry } from '@radoslavirha/otel';
import { MigrationCommandRunner } from '@radoslavirha/tsed-migrations';
import { MigrateCommand } from './commands/MigrateCommand.js';
import './providers/CommandLoggerProvider.js';

/**
 * Command entry point, run by the migration Job: `node dist/cli.js migrate up`. Argument parsing,
 * exit codes, the logger swap and teardown are `MigrationCommandRunner`'s.
 *
 * It must not import `Server.ts`, `index.ts`, controllers or `providers/index.ts`: those pull in
 * the HTTP platform, and a command needs DI, the logger and PostgreSQL only. Nor
 * `providers/MigrationsProvider.ts`: `load()` would run its `$onInit`, which in `VERIFY` mode
 * refuses to start while migrations are pending. Nor `storage/postgres/PostgresService.ts`: the
 * migration session is a client of its own, and the command needs no pool. Nor the HTTP
 * `LoggerProvider` and `AuthProvider`: that logger names the caller through `PrincipalService`,
 * and a command has no caller. `cli.spec.ts` enforces all of it.
 */
const runner = new MigrationCommandRunner({
    command: MigrateCommand,
    shutdown: () => openTelemetry.shutdown()
});

process.exit(await runner.run(process.argv.slice(2)));
