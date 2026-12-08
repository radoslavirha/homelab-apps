import { defaultConfig } from '@radoslavirha/config-vitest';
import { defineConfig, mergeConfig } from 'vitest/config';

export default defineConfig(mergeConfig(defaultConfig, {
    test: {
        // Console output (logger lines included) is printed only for a failing test.
        silent: 'passed-only',
        globalSetup: [import.meta.resolve('@radoslavirha/config-vitest/mongo-setup')],
        coverage: {
            exclude: [
                'src/models/**',
                'src/otel/**',
                'src/controllers/**',
                'src/storage/**/dto/**',
                'src/index.ts',
                'src/cli.ts',
                'src/Server.ts'
            ],
            thresholds: {
                // Decorator metadata adds a `typeof Token === 'undefined' ? Object : Token` branch
                // per decorated constructor, property and method that no test can take.
                branches: 92
            }
        }
    }
}));
