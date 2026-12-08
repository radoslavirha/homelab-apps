import { defaultConfig } from '@radoslavirha/config-vitest';
import { defineConfig, mergeConfig } from 'vitest/config';

export default defineConfig(mergeConfig(defaultConfig, {
    test: {
        // Console output (logger lines included) is printed only for a failing test.
        silent: 'passed-only',
        // MongoDB is the only storage, so the controller integration specs boot against a
        // real one (Docker required). Each `TestContainersMongo.bootstrap` gets its own database.
        globalSetup: [import.meta.resolve('@tsed/testcontainers-mongo/vitest/setup')],
        coverage: {
            // `cli.ts` runs only as a child process (`cli.integration.spec.ts`), where coverage does not reach.
            exclude: ['src/models/**', 'src/test/**', 'src/cli.ts'],
            thresholds: {
                lines: 83,
                functions: 87,
                statements: 83,
                branches: 73
            }
        }
    }
}));
