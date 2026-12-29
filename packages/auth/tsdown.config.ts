import { cjsConfig, esmConfig } from '@radoslavirha/config-tsdown';
import { defineConfig } from 'tsdown';

/** `testing` is an entry of its own: it signs tokens, which nothing in the main entry does. */
const entry = ['src/index.ts', 'src/testing.ts'];

export default defineConfig([
    { ...cjsConfig, entry },
    { ...esmConfig, entry }
]);
