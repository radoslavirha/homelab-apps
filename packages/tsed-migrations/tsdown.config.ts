import { cjsConfig, esmConfig } from '@radoslavirha/config-tsdown';
import { defineConfig } from 'tsdown';

/**
 * One entry per engine. `umzug` and `mongoose` (MongoDB), `pg` and `node-pg-migrate`
 * (PostgreSQL) are **optional** peer dependencies, so each engine is reachable only through its
 * own subpath. Bundling one into the main entry would make every consumer resolve its driver at
 * import time, including an app on the other database.
 */
const entry = {
    index: 'src/index.ts',
    mongodb: 'src/mongodb/index.ts',
    postgres: 'src/postgres/index.ts'
};

export default defineConfig([
    { ...cjsConfig, entry },
    { ...esmConfig, entry }
]);
