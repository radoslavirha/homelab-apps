import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';

/**
 * Vitest global setup: one Postgres for the whole run. `TestPostgres` gives each test a database
 * of its own on it. The connection reaches the workers through the environment: they are forked
 * after this runs and inherit it.
 */
let container: StartedPostgreSqlContainer | undefined;

export async function setup(): Promise<void> {
    container = await new PostgreSqlContainer('pgvector/pgvector:pg18').start();

    process.env.TSED_MIGRATIONS_TEST_PG_URL = container.getConnectionUri();
}

export async function teardown(): Promise<void> {
    await container?.stop();
}
