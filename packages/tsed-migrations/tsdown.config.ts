import { cjsConfig, esmConfig } from '@radoslavirha/config-tsdown';
import { defineConfig } from 'tsdown';

/**
 * Two entries, not one. `umzug` and `mongoose` are **optional** peer dependencies, so the
 * MongoDB engine is reachable only through the `/mongodb` subpath. Bundling it into the main
 * entry would make every consumer resolve `umzug` at import time, including a Postgres app.
 */
const entry = {
    index: 'src/index.ts',
    mongodb: 'src/mongodb/index.ts'
};

export default defineConfig([
    { ...cjsConfig, entry },
    { ...esmConfig, entry }
]);
