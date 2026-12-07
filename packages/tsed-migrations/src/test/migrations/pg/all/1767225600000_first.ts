import type { MigrationBuilder } from 'node-pg-migrate';

/** Records each execution, and takes long enough that two runners started together overlap. */
export const up = (pgm: MigrationBuilder): void => {
    pgm.sql('CREATE TABLE runs (id serial PRIMARY KEY, migration text NOT NULL)');
    pgm.sql("INSERT INTO runs (migration) VALUES ('first')");
    pgm.sql('SELECT pg_sleep(0.2)');
};
