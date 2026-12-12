import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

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
const IMPORT = /(?:import|export)\s[^'"]*?from\s+['"](\.[^'"]+)['"]|import\s+['"](\.[^'"]+)['"]/g;

function resolveImport(from: string, spec: string): string {
    const base = path.resolve(path.dirname(from), spec.replace(/\.js$/, ''));
    return [`${base}.ts`, path.join(base, 'index.ts')].find((candidate) => existsSync(candidate)) ?? `${base}.ts`;
}

function reachable(entry: string): string[] {
    const seen = new Set<string>();
    const queue = [entry];
    while (queue.length > 0) {
        const file = queue.pop()!;
        if (seen.has(file) || !existsSync(file)) {
            continue;
        }
        seen.add(file);
        for (const match of readFileSync(file, 'utf8').matchAll(IMPORT)) {
            queue.push(resolveImport(file, (match[1] ?? match[2])!));
        }
    }
    return [...seen].map((file) => path.relative(SRC, file));
}

describe('cli.ts import rule', () => {
    it('reaches the command and the command logger provider', () => {
        const files = reachable(path.join(SRC, 'cli.ts'));
        expect(files).toContain(path.join('commands', 'MigrateCommand.ts'));
        expect(files).toContain(path.join('providers', 'CommandLoggerProvider.ts'));
    });

    it('never reaches the HTTP platform, controllers, the providers barrel, the boot step, the pool or the HTTP logger and auth', () => {
        const offenders = reachable(path.join(SRC, 'cli.ts')).filter((file) => FORBIDDEN.some((rule) => rule.test(file)));
        expect(offenders).toEqual([]);
    });
});
