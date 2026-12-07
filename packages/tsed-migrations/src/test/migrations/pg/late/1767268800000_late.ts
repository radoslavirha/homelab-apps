import type { MigrationBuilder } from 'node-pg-migrate';

/** Sorts between `first` and `second`: merged after `second` was applied. */
export const up = (pgm: MigrationBuilder): void => {
    pgm.sql("INSERT INTO runs (migration) VALUES ('late')");
};
