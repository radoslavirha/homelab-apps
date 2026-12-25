import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { ImportGraph } from './test/ImportGraph.js';

const SRC = path.dirname(fileURLToPath(import.meta.url));
const FORBIDDEN = [
    /(^|\/)Server\.ts$/,
    /(^|\/)index\.ts$/,
    /(^|\/)controllers\//,
    /(^|\/)providers\/index\.ts$/,
    // Its `$onInit` would run on `load()`, and in `VERIFY` refuse to start before the command applies.
    /(^|\/)providers\/MigrationsProvider\.ts$/,
    // The pool: the migration session is a client of its own.
    /(^|\/)storage\/postgres\/PostgresService\.ts$/,
    // The HTTP logger and auth: a command logs through `CommandLoggerProvider` and has no caller.
    /(^|\/)providers\/LoggerProvider\.ts$/,
    /(^|\/)providers\/AuthProvider\.ts$/
];

describe('cli.ts import rule', () => {
    it('reaches the command and the command logger provider', () => {
        const files = ImportGraph.reachable(SRC, 'cli.ts');
        expect(files).toContain(path.join('commands', 'MigrateCommand.ts'));
        expect(files).toContain(path.join('providers', 'CommandLoggerProvider.ts'));
    });

    it('never reaches the HTTP platform, controllers, the providers barrel, the boot step, the pool or the HTTP logger and auth', () => {
        const offenders = ImportGraph.reachable(SRC, 'cli.ts').filter((file) => FORBIDDEN.some((rule) => rule.test(file)));
        expect(offenders).toEqual([]);
    });
});
