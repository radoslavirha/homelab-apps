import { randomUUID } from 'node:crypto';
import { CommonUtils } from '@radoslavirha/utils';
import pg from 'pg';

/** A fresh database per test on the Postgres started by `postgresSetup.ts`. */
export class TestPostgres {
    private constructor(
        private readonly admin: pg.Client,
        private readonly name: string,
        public readonly connection: pg.ClientConfig
    ) {}

    public static async open(): Promise<TestPostgres> {
        const url = process.env.TSED_MIGRATIONS_TEST_PG_URL as string;
        const name = `test_${randomUUID().replaceAll('-', '')}`;
        const admin = new pg.Client({ connectionString: url });

        await admin.connect();
        await admin.query(`CREATE DATABASE ${name}`);

        const connection = new URL(url);
        connection.pathname = `/${name}`;

        return new TestPostgres(admin, name, { connectionString: connection.toString() });
    }

    /** A client of its own on this test's database; the caller ends it. */
    public async connect(): Promise<pg.Client> {
        const client = new pg.Client(this.connection);

        await client.connect();

        return client;
    }

    /** What the fixture migrations recorded in `runs`, in order; empty before the first ran. */
    public async runs(): Promise<string[]> {
        return this.column('runs', 'migration', 'id');
    }

    /** The names in the migrations table, in the order they ran. */
    public async recorded(): Promise<string[]> {
        return this.column('pgmigrations', 'name', 'run_on, id');
    }

    public async close(): Promise<void> {
        await this.admin.query(`DROP DATABASE ${this.name} WITH (FORCE)`);
        await this.admin.end();
    }

    /** One text column of a table, sorted; empty when the table does not exist yet. */
    private async column(table: string, column: string, orderBy: string): Promise<string[]> {
        const client = await this.connect();

        try {
            const exists = await client.query<{ found: string | null }>('SELECT to_regclass($1) AS found', [table]);

            if (CommonUtils.isNull(exists.rows[0].found)) {
                return [];
            }

            const result = await client.query<Record<string, string>>(`SELECT ${column} FROM ${table} ORDER BY ${orderBy}`);

            return result.rows.map((row) => row[column]);
        } finally {
            await client.end();
        }
    }
}
