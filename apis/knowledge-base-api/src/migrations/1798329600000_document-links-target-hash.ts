import type { MigrationBuilder } from 'node-pg-migrate';

/**
 * The `target` of an external link is its whole URL, which has no length limit: a diagram editor
 * keeps its state in it. A btree entry over about 2700 bytes is refused, and that fails the index
 * run. A hash index stores only the hash of a value. Backlinks find a `target` by equality and
 * filter `target_kb` afterwards.
 *
 * `down` fails while a link too long for the btree index is stored.
 */
export const up = (pgm: MigrationBuilder): void => {
    pgm.sql(`
DROP INDEX document_links_target_idx;
CREATE INDEX document_links_target_idx ON document_links USING hash (target);
`);
};

export const down = (pgm: MigrationBuilder): void => {
    pgm.sql(`
DROP INDEX document_links_target_idx;
CREATE INDEX document_links_target_idx ON document_links (target_kb, target);
`);
};
