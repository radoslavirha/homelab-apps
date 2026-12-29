import type { MigrationBuilder } from 'node-pg-migrate';

/** The server ends this session's connection while its query runs, as in a restart of the database. */
export const up = (pgm: MigrationBuilder): void => {
    pgm.sql('SELECT pg_terminate_backend(pg_backend_pid())');
};
