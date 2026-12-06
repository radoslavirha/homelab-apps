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
            // Below the 90 of the other packages on purpose: the first tests cover the runs the
            // plan asked for (fresh, re-run, two runners, verify behind/ahead, .ts/.js names).
            // Lease timeout, takeover and a lost heartbeat, and a failing order check, come with
            // the hardening phase; raise these with them.
            thresholds: {
                branches: 60,
                functions: 80,
                lines: 80,
                statements: 79
            }
        }
    }
}));
