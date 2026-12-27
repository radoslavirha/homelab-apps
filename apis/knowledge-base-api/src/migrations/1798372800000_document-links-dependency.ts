import type { MigrationBuilder } from 'node-pg-migrate';

/**
 * `document_links.dependency`: the document declares that it depends on the target, under one of its
 * knowledge base's `impact.keys`. The default lets an older version, which does not know the column,
 * go on inserting during a rollout. The new extractor version makes the next run write the links of
 * every document again, so nothing is filled here.
 */
export const up = (pgm: MigrationBuilder): void => {
    pgm.sql('ALTER TABLE document_links ADD COLUMN dependency boolean NOT NULL DEFAULT false;');
};

export const down = (pgm: MigrationBuilder): void => {
    pgm.sql('ALTER TABLE document_links DROP COLUMN dependency;');
};
