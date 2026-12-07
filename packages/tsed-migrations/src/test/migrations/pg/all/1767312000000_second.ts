import type { MigrationBuilder } from 'node-pg-migrate';

export const up = (pgm: MigrationBuilder): void => {
    pgm.sql("INSERT INTO runs (migration) VALUES ('second')");
};
