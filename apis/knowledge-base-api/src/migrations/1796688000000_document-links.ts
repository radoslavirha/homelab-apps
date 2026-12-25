import type { MigrationBuilder } from 'node-pg-migrate';

/**
 * `document_links`: each document's outgoing links, as the indexer resolved them by path alone.
 * Whether a target exists is asked at query time, by joining on `documents`. A document's rows
 * go with it (`ON DELETE CASCADE`); backlinks are found by `(target_kb, target)`.
 *
 * `documents.links_version` is the link extractor version a row's links were written with; `0`,
 * the default, is "never extracted". The upsert re-extracts a document whose version is behind,
 * even when its content did not change. An incremental run never reaches an unchanged document,
 * so the cursors are cleared: the next run lists every knowledge base in full and fills the links
 * of every row. That is a listing, not a re-embed — no chunk changes.
 */
export const up = (pgm: MigrationBuilder): void => {
    pgm.sql(`
CREATE TABLE document_links (
    id bigserial PRIMARY KEY,
    source_document_id bigint NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
    target_kb text,
    target text NOT NULL,
    url text,
    anchor text,
    origin text NOT NULL,
    state text NOT NULL
);
CREATE INDEX document_links_source_idx ON document_links (source_document_id);
CREATE INDEX document_links_target_idx ON document_links (target_kb, target);
ALTER TABLE documents ADD COLUMN links_version smallint NOT NULL DEFAULT 0;
UPDATE knowledge_bases SET cursor = NULL;
`);
};

export const down = (pgm: MigrationBuilder): void => {
    pgm.sql(`
DROP TABLE document_links;
ALTER TABLE documents DROP COLUMN links_version;
`);
};
