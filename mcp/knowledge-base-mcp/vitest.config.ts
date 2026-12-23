import { defaultConfig } from '@radoslavirha/config-vitest';
import { defineConfig, mergeConfig } from 'vitest/config';

export default defineConfig(mergeConfig(defaultConfig, {
    test: {
        // Console output (logger lines included) is printed only for a failing test.
        silent: 'passed-only',
        coverage: {
            // The bootstrap and the OTel preload run only as a real process.
            exclude: ['src/index.ts', 'src/otel/**'],
            thresholds: {
                lines: 90,
                functions: 90,
                statements: 90,
                // Decorator metadata adds a `typeof Token === 'undefined' ? Object : Token` branch
                // per decorated constructor, property and method that no test can take.
                branches: 81
            }
        }
    }
}));
