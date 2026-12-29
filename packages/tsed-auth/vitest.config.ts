import { defaultConfig } from '@radoslavirha/config-vitest';
import { defineConfig, mergeConfig } from 'vitest/config';

export default defineConfig(mergeConfig(defaultConfig, {
    test: {
        // Console output (logger lines included) is printed only for a failing test.
        silent: 'passed-only',
        // decorators.spec.ts imports @radoslavirha/tsed-swagger. That loads `config`, and a library has no config/ directory.
        env: {
            SUPPRESS_NO_CONFIG_WARNING: '1',
            SUPPRESS_STRICTNESS_CHECK: '1'
        },
        coverage: {
            exclude: ['src/test/**'],
            thresholds: {
                branches: 90,
                functions: 90,
                lines: 90,
                statements: 90
            }
        }
    }
}));
