import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/**
 * Runs `cli.ts` from source in a child process, as the Job runs `dist/cli.js`. The child gets this
 * file's database from the environment `setupDatabase.ts` set: empty but for the `vector`
 * extension, since no test here boots the server.
 */
const cli = (args: string[], env: NodeJS.ProcessEnv = {}): { status: number | null; output: string } => {
    const result = spawnSync(process.execPath, ['--import', '@swc-node/register/esm-register', 'src/cli.ts', ...args], {
        cwd: ROOT,
        encoding: 'utf8',
        timeout: 60_000,
        env: { ...process.env, NODE_ENV: 'test', SWCRC: 'true', ...env }
    });

    return { status: result.status, output: `${result.stdout}${result.stderr}` };
};

const query = async <T extends pg.QueryResultRow>(sql: string): Promise<T[]> => {
    const client = new pg.Client({
        host: process.env.KNOWLEDGE_BASE_DATABASE_HOST,
        port: Number(process.env.KNOWLEDGE_BASE_DATABASE_PORT),
        database: process.env.KNOWLEDGE_BASE_DATABASE_NAME,
        user: process.env.KNOWLEDGE_BASE_DATABASE_USER,
        password: process.env.KNOWLEDGE_BASE_DATABASE_PASSWORD
    });

    await client.connect();
    try {
        return (await client.query<T>(sql)).rows;
    } finally {
        await client.end();
    }
};

describe('cli.ts (child process)', () => {
    it('exits 2 on an unknown command', () => {
        const { status, output } = cli(['migrate', 'down']);

        expect(status).toBe(2);
        expect(output).toContain('Usage: cli.js migrate up');
    });

    it('exits 1 when PostgreSQL cannot be reached', () => {
        expect(cli(['migrate', 'up'], { KNOWLEDGE_BASE_DATABASE_HOST: '127.0.0.1', KNOWLEDGE_BASE_DATABASE_PORT: '1' }).status).toBe(1);
    });

    // In this order: the first run finds an empty database, the second the one the first left.
    it('migrate up applies the migrations and the reconcile on an empty database, then exits 0', async () => {
        expect.assertions(4);

        expect(cli(['migrate', 'up']).status).toBe(0);

        expect((await query<{ name: string }>('SELECT name FROM pgmigrations ORDER BY id')).map((row) => row.name)).toEqual([
            '1791979200000_initial',
            '1796342400000_documents-computed',
            '1796688000000_document-links',
            '1796774400000_chunks-version',
            '1798329600000_document-links-target-hash',
            '1798372800000_document-links-dependency'
        ]);
        expect((await query<{ id: string }>('SELECT id FROM knowledge_bases ORDER BY id')).length).toBeGreaterThan(0);
        expect(await query("SELECT indexname FROM pg_indexes WHERE tablename = 'embeddings' AND indexdef LIKE '%hnsw%'")).toHaveLength(1);
    });

    it('migrate up on a migrated database applies nothing, and exits 0', async () => {
        expect.assertions(2);

        const { status, output } = cli(['migrate', 'up']);

        expect(status).toBe(0);
        expect(output).toContain('No pending migrations.');
    });
});
