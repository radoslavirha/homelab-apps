import type { MigrationBuilder } from 'node-pg-migrate';

/**
 * `documents.chunks_version` is the chunker version (`MarkdownChunkerService.VERSION`) a row's
 * chunks were cut with; `0`, the default, is "before versions were recorded". While any row of a
 * knowledge base is behind, the indexer lists it in full instead of from its cursor, and the
 * upsert re-chunks every listed document. A chunk whose text did not change keeps its hash, and so
 * its embeddings.
 *
 * The cursors stay as they are: the stale rows themselves make the next run list in full, so
 * nothing here has to clear them.
 */
export const up = (pgm: MigrationBuilder): void => {
    pgm.sql('ALTER TABLE documents ADD COLUMN chunks_version smallint NOT NULL DEFAULT 0;');
};

export const down = (pgm: MigrationBuilder): void => {
    pgm.sql('ALTER TABLE documents DROP COLUMN chunks_version;');
};
