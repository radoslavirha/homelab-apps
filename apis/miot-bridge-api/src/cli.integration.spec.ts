import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** The process starts the whole app from source: 1 to 2 s, but more than Vitest's 5 s on a busy machine. */
const TIME_LIMIT_MS = 60_000;

/** Runs `cli.ts migrate up` from source in a child process, as the Job runs `dist/cli.js`. */
const migrateUp = (config: object = {}): { status: number | null; output: string } => {
    const result = spawnSync(process.execPath, ['--import', '@oxc-node/core/register', 'src/cli.ts', 'migrate', 'up'], {
        cwd: ROOT,
        encoding: 'utf8',
        timeout: TIME_LIMIT_MS,
        env: { ...process.env, NODE_ENV: 'test', NODE_CONFIG: JSON.stringify(config) }
    });

    return { status: result.status, output: `${result.stdout}${result.stderr}` };
};

describe('cli.ts migrate up (child process)', { timeout: TIME_LIMIT_MS }, () => {
    // `@tsed/mongoose` ends a failed connection with a bare `process.exit()`; without an exit code
    // set beforehand the Job would report success.
    it('exits 1 when MongoDB cannot be reached', () => {
        const { status } = migrateUp({
            mongodb: {
                enabled: true,
                url: 'mongodb://127.0.0.1:1/miot-bridge-api-test',
                connectionOptions: { serverSelectionTimeoutMS: 500 }
            }
        });

        expect(status).toBe(1);
    });

    // MongoDB is this app's only storage: a config that disables it does not parse.
    it('exits 1 when the configuration does not parse', () => {
        const { status } = migrateUp({ mongodb: { enabled: false } });

        expect(status).toBe(1);
    });
});
