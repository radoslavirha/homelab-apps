import { defaultConfig } from '@radoslavirha/config-vitest';
import { defineConfig, mergeConfig } from 'vitest/config';

export default defineConfig(mergeConfig(defaultConfig, {
    test: {
        // Console output (logger lines included) is printed only for a failing test.
        silent: 'passed-only',
        setupFiles: ['./src/test/setup.ts'],
        // Spins a real MongoDB for the Mongo check's integration spec. Mocking `readyState`
        // proves the mapping table but assumes the premise the whole design rests on —
        // that it actually drops on a real disconnect. That is mongoose's behaviour, so it
        // needs a real connection.
        globalSetup: [import.meta.resolve('@radoslavirha/config-vitest/mongo-setup')],
        coverage: {
            exclude: ['src/test/**'],
            thresholds: {
                // Below the 90 of the rest: with decorator metadata emitted, every decorated
                // property adds a `typeof Token === 'undefined' ? Object : Token` branch to the
                // compiled spec source that no test can take (27 -> 33 branches, 5 uncovered).
                branches: 84,
                functions: 90,
                lines: 90,
                statements: 90
            }
        }
    }
}));
