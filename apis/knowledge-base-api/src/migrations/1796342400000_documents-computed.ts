import type { MigrationBuilder } from 'node-pg-migrate';

/**
 * `documents.computed`: what the source derives from where a document lives (git: `area` from
 * the first path segment; a mirrored doc's `repos` was derived here too until it moved to the
 * frontmatter the mirror writes), kept apart from `metadata`, which is
 * now only what the document itself says (its frontmatter). Filters match either column.
 *
 * Existing rows hold the derived keys inside `metadata`, over whatever the frontmatter said, and
 * an incremental run never touches an unchanged document. So the cursors are cleared: the next
 * run lists each knowledge base in full and rewrites every row in the new shape. That is a
 * listing and a text rewrite, not a re-embed — a chunk keeps its vectors unless its hash changed,
 * and a scheduled run still defers an embedding backlog above `indexer.maxScheduledEmbeddings`.
 */
export const up = (pgm: MigrationBuilder): void => {
    pgm.sql(`
ALTER TABLE documents ADD COLUMN computed jsonb NOT NULL DEFAULT '{}';
CREATE INDEX documents_computed_idx ON documents USING gin (computed);
UPDATE knowledge_bases SET cursor = NULL;
`);
};

export const down = (pgm: MigrationBuilder): void => {
    pgm.sql(`
ALTER TABLE documents DROP COLUMN computed;
UPDATE knowledge_bases SET cursor = NULL;
`);
};
