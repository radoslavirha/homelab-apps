import { CommonUtils, DefaultsUtil } from '@radoslavirha/utils';
import { runner, type RunnerOption } from 'node-pg-migrate';
import pg from 'pg';
import { MigrationEventType } from '../core/MigrationEventType.enum.js';
import { MigrationEvents } from '../core/MigrationEvents.js';
import { MigrationFiles } from '../core/MigrationFiles.js';
import { MigrationOrderCheck } from '../core/MigrationOrderCheck.js';
import type { MigrationRunResult } from '../core/MigrationRunResult.js';
import { MigrationsBehindError } from '../core/MigrationsBehindError.js';
import type { MigrationVerifyResult } from '../core/MigrationVerifyResult.js';
import type { Migrator } from '../core/Migrator.js';
import type { PostgresMigratorOptions } from './PostgresMigratorOptions.js';

/**
 * The PostgreSQL engine: node-pg-migrate's `runner` for `up`, and the package's own reads of the
 * migrations table for `pending` and `verify`.
 *
 * **Session.** Every call opens a dedicated `pg.Client` and ends it afterwards. The session sets
 * `lock_timeout`, so an `ALTER TABLE` that waits for a lock fails instead of blocking every query
 * queued behind it, and `statement_timeout = 0`, so a long migration is bounded by the Job's
 * deadline rather than by a request timeout. Neither may leak into a pool that serves requests.
 *
 * **`up`** runs the runner with `checkOrder`, `singleTransaction` (all pending migrations commit
 * together or not at all) and `advisoryLockMode: 'wait'` on node-pg-migrate's default lock key,
 * so every runner on the database, this one or an older app's, excludes the others.
 * `lock_timeout` bounds that wait too: a runner that waits longer for another runner's lock
 * fails with "canceling statement due to lock timeout" and applies nothing.
 * Without migration files it applies nothing and does not start the runner, which fails on a
 * folder that does not exist.
 *
 * **`pending` and `verify`** read the table directly and run `MigrationOrderCheck`, so a pod in
 * `VERIFY` catches a migration merged late with a name that sorts before an applied one, as the
 * runner does inside `up`.
 *
 * The runner names a migration by its file's basename without extension, as `MigrationFiles`
 * does, and is given an ignore pattern that skips the files `MigrationFiles` skips, so both see
 * the same migrations. The runner sorts by a leading timestamp, `MigrationFiles` by code units:
 * keep the prefixes one width (node-pg-migrate's `Date.now()` prefix does) and the two agree.
 *
 * Events: `RunFinished` and `RunFailed`. The runner takes its lock itself and reports nothing
 * per migration, so there is no `RunStarted` and no `MigrationApplied`.
 */
export class PostgresMigrator implements Migrator {
    public static readonly DEFAULT_LOCK_TIMEOUT_MS = 10_000;
    public static readonly DEFAULT_MIGRATIONS_TABLE = 'pgmigrations';

    /**
     * Matched by the runner against each file name, anchored (`^…$`): dot files, declarations,
     * specs, and anything that is not a script, the same files `MigrationFiles` skips.
     */
    private static readonly IGNORE_PATTERN = String.raw`\..*|.*\.d\.[cm]?ts|.*\.(?:spec|test)\.[cm]?[jt]s|.*(?<!\.[cm]?[jt]s)`;

    private readonly files: MigrationFiles;
    private readonly orderCheck = new MigrationOrderCheck();
    private readonly events: MigrationEvents;
    private readonly table: string;
    private readonly lockTimeoutMs: number;

    public constructor(private readonly options: PostgresMigratorOptions) {
        this.events = options.events ?? new MigrationEvents();
        this.files = new MigrationFiles(this.events);
        this.table = DefaultsUtil.string(options.migrationsTable, PostgresMigrator.DEFAULT_MIGRATIONS_TABLE);
        this.lockTimeoutMs = DefaultsUtil.number(options.lockTimeoutMs, PostgresMigrator.DEFAULT_LOCK_TIMEOUT_MS);
    }

    public async up(): Promise<MigrationRunResult> {
        const started = Date.now();

        try {
            const files = await this.files.list(this.options.directory);
            const applied = CommonUtils.isEmpty(files) ? [] : await this.run();

            this.events.emit({ type: MigrationEventType.RunFinished, applied, durationMs: Date.now() - started });

            return { applied };
        } catch (error) {
            this.events.emit({ type: MigrationEventType.RunFailed, error, durationMs: Date.now() - started });
            throw error;
        }
    }

    public async pending(): Promise<string[]> {
        const { pending } = await this.state();

        return pending;
    }

    public async verify(): Promise<MigrationVerifyResult> {
        const { applied, pending, known } = await this.state();

        if (!CommonUtils.isEmpty(pending)) {
            throw new MigrationsBehindError(pending);
        }

        return { applied, ahead: applied.filter((name) => !known.has(name)) };
    }

    private async run(): Promise<string[]> {
        const migrations = await this.withSession((client) => runner(this.runnerOptions(client)));

        return migrations.map((migration) => migration.name);
    }

    /** Applied names from the table, pending names from the folder; fails when they are out of order. */
    private async state(): Promise<{ applied: string[]; pending: string[]; known: Set<string> }> {
        const files = await this.files.list(this.options.directory);
        const applied = await this.withSession((client) => this.appliedNames(client));
        const recorded = new Set(applied);
        const pending = files.map((file) => file.name).filter((name) => !recorded.has(name));

        this.orderCheck.assert(applied, pending);

        return { applied, pending, known: new Set(files.map((file) => file.name)) };
    }

    /** In the runner's own order. A database nothing has migrated yet has no table, and nothing applied. */
    private async appliedNames(client: pg.Client): Promise<string[]> {
        const exists = await client.query<{ table: string | null }>('SELECT to_regclass($1) AS "table"', [client.escapeIdentifier(this.table)]);

        if (CommonUtils.isNull(exists.rows[0].table)) {
            return [];
        }

        const rows = await client.query<{ name: string }>(`SELECT name FROM ${client.escapeIdentifier(this.table)} ORDER BY run_on, id`);

        return rows.rows.map((row) => row.name);
    }

    private runnerOptions(client: pg.Client): RunnerOption {
        return {
            dbClient: client,
            dir: this.options.directory,
            ignorePattern: PostgresMigrator.IGNORE_PATTERN,
            migrationsTable: this.table,
            direction: 'up',
            checkOrder: true,
            singleTransaction: true,
            advisoryLockMode: 'wait',
            // The app reports from the events and the result; the runner's own lines would only repeat them.
            logger: { info: () => undefined, warn: () => undefined, error: () => undefined }
        };
    }

    private async withSession<T>(work: (client: pg.Client) => Promise<T>): Promise<T> {
        const client = new pg.Client(this.options.connection);

        await client.connect();

        try {
            await client.query(
                "SELECT set_config('lock_timeout', $1, false), set_config('statement_timeout', '0', false)",
                [`${this.lockTimeoutMs}ms`]
            );

            return await work(client);
        } finally {
            await client.end();
        }
    }
}
