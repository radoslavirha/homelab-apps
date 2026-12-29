import { cjsConfig, esmConfig } from '@radoslavirha/config-tsdown';
import { defineConfig } from 'tsdown';

/**
 * `testing` is an entry of its own: it signs tokens, and a test that needs one only must not import the
 * main entry, which registers `AuthenticationService`.
 */
const entry = ['src/index.ts', 'src/testing.ts'];

export default defineConfig([
    { ...cjsConfig, entry },
    { ...esmConfig, entry }
]);
