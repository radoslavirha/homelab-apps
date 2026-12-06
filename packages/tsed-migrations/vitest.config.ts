import { defaultConfig } from '@radoslavirha/config-vitest';
import { defineConfig, mergeConfig } from 'vitest/config';

export default defineConfig(mergeConfig(defaultConfig, {
    test: {
        // Console output (logger lines included) is printed only for a failing test.
        silent: 'passed-only',
        setupFiles: ['./src/test/setup.ts'],
        // The lock, the order check and the migrations record live in MongoDB; what they
        // promise (an atomic insert, a duplicate key) is the server's behaviour, so the tests
        // run against a real one.
        globalSetup: [import.meta.resolve('@tsed/testcontainers-mongo/vitest/setup')],
        coverage: {
            exclude: ['src/test/**'],
            // Branches sit below the 90 of the other packages. Not covered: a migration folder with
            // two files of one name, a file without `up`, a lease insert failing with an error other
            // than a duplicate key, and the boot step's "no pending migrations" log line.
            thresholds: {
                branches: 80,
                functions: 90,
                lines: 95,
                statements: 95
            }
        }
    }
}));
