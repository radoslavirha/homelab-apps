import { Serializer } from '@radoslavirha/tsed-common';
import { ArrayUtils, CommonUtils, ObjectUtils } from '@radoslavirha/utils';
import { ProviderScope, Scope, Service } from '@tsed/di';
import type pg from 'pg';
import {
    DOCUMENT_CHANGE_VALUE_UNCHANGED,
    DOCUMENT_CHANGE_VALUE_UPSERT,
    type DocumentChange
} from '../../otel/telemetry.js';
import type { GraphFilterGroup } from '../../models/GraphFilterGroup.js';
import type { MetadataFilter } from '../../models/MetadataFilter.js';
import type { ChunkDTO } from './dto/ChunkDTO.js';
import { DocumentBacklinkDTO } from './dto/DocumentBacklinkDTO.js';
import { DocumentForwardLinkDTO } from './dto/DocumentForwardLinkDTO.js';
import { DocumentDependentDTO } from './dto/DocumentDependentDTO.js';
import { DocumentDTO } from './dto/DocumentDTO.js';
import { DocumentGraphLinkDTO } from './dto/DocumentGraphLinkDTO.js';
import { DocumentGraphNodeDTO } from './dto/DocumentGraphNodeDTO.js';
import type { DocumentLinkDTO } from './dto/DocumentLinkDTO.js';
import { DocumentListItemDTO } from './dto/DocumentListItemDTO.js';
import { FacetValueDTO } from './dto/FacetValueDTO.js';
import { PostgresService } from './PostgresService.js';
import { PostgresSql } from './PostgresSql.js';

/** Where a listing page starts: after this document, in `(kb, externalId)` order. */
export interface DocumentListPosition {
    readonly kb: string;
    readonly externalId: string;
}

/** The link id one configured knowledge base declares in its `kb.yaml`. */
export interface KnowledgeBaseLinkId {
    readonly kb: string;
    readonly linkId: string;
}

/** Which document columns a links query adds besides `title`. */
export interface LinkInclude {
    readonly metadata: boolean;
    readonly computed: boolean;
}

const DOCUMENT_COLUMNS = 'd.kb, d.external_id, d.title, d.date::text AS date, d.url, d.content, d.version, d.metadata, d.computed';

@Service()
@Scope(ProviderScope.SINGLETON)
export class DocumentRepository {
    public constructor(private readonly postgres: PostgresService) {}

    /**
     * Writes one document, its chunks and its outgoing links in one transaction.
     *
     * A document whose fields and chunk hashes are all unchanged only gets its `version` and
     * `url` bumped — a full rebuild is mostly that. The url is not compared: a source may derive
     * it from the revision it read (a git permalink names the commit, not the file's blob), so it changes whenever that does. Otherwise the chunks are reconciled by hash: a
     * chunk whose hash survives keeps its row, so its embeddings survive with it, and only new
     * or changed text is embedded again.
     *
     * The links are replaced on every upsert, also of an unchanged document: what a document yields
     * depends on the settings and the extractor, not on its content alone. Only links stored by a
     * newer `linksVersion` are left alone. That does not count as a change to the document.
     * `chunksVersion` is recorded the same way: a document listed again
     * because its chunks were cut by an older chunker is re-chunked like any other, and is
     * unchanged when its chunk hashes are.
     */
    public upsert(
        document: DocumentDTO,
        tsConfig: string,
        chunks: readonly ChunkDTO[],
        links: readonly DocumentLinkDTO[],
        linksVersion: number,
        chunksVersion: number
    ): Promise<DocumentChange> {
        return this.postgres.transaction(async (client) => {
            const { rows: existing } = await client.query<{ id: string; hashes: string[]; links_version: number; chunks_version: number }>(
                `SELECT d.id, d.links_version, d.chunks_version, ${DOCUMENT_COLUMNS},
                        coalesce((SELECT array_agg(c.hash ORDER BY c.ord) FROM chunks c WHERE c.document_id = d.id), '{}') AS hashes
                 FROM documents d WHERE d.kb = $1 AND d.external_id = $2
                 FOR UPDATE`,
                [document.kb, document.externalId]
            );
            const [row] = existing;

            if (CommonUtils.notUndefined(row)) {
                const stored = Serializer.deserialize(row, DocumentDTO);

                if (DocumentRepository.sameDocument(stored, document) && DocumentRepository.sameHashes(row.hashes, chunks)) {
                    await client.query(
                        'UPDATE documents SET version = $2, url = $3, links_version = $4, chunks_version = $5 WHERE id = $1',
                        [row.id, document.version, document.url, Math.max(row.links_version, linksVersion), Math.max(row.chunks_version, chunksVersion)]
                    );

                    if (row.links_version <= linksVersion) {
                        await this.replaceLinks(client, row.id, links);
                    }

                    return DOCUMENT_CHANGE_VALUE_UNCHANGED;
                }
            }

            const { rows } = await client.query<{ id: string }>(
                `INSERT INTO documents (kb, external_id, title, date, url, content, version, metadata, computed, links_version, chunks_version)
                 VALUES ($1, $2, $3, $4::date, $5, $6, $7, $8::jsonb, $9::jsonb, $10, $11)
                 ON CONFLICT (kb, external_id) DO UPDATE SET
                     title = EXCLUDED.title, date = EXCLUDED.date, url = EXCLUDED.url, content = EXCLUDED.content,
                     version = EXCLUDED.version, metadata = EXCLUDED.metadata, computed = EXCLUDED.computed,
                     links_version = EXCLUDED.links_version, chunks_version = EXCLUDED.chunks_version
                 RETURNING id`,
                [
                    document.kb,
                    document.externalId,
                    document.title,
                    document.date,
                    document.url,
                    document.content,
                    document.version,
                    JSON.stringify(document.metadata),
                    JSON.stringify(document.computed),
                    linksVersion,
                    chunksVersion
                ]
            );

            await this.reconcileChunks(client, rows[0].id, tsConfig, document.title, chunks);
            await this.replaceLinks(client, rows[0].id, links);

            return DOCUMENT_CHANGE_VALUE_UPSERT;
        });
    }

    /** Deletes the named documents; chunks and embeddings go with them. Returns how many. */
    public async delete(kb: string, externalIds: readonly string[]): Promise<number> {
        if (CommonUtils.isEmpty(externalIds)) {
            return 0;
        }

        const result = await this.postgres.query(
            'DELETE FROM documents WHERE kb = $1 AND external_id = ANY($2::text[])',
            [kb, externalIds]
        );

        return result.rowCount ?? 0;
    }

    /** Deletes every document of the KB not named in `keep`. Returns how many. */
    public async deleteAllExcept(kb: string, keep: readonly string[]): Promise<number> {
        const result = await this.postgres.query(
            'DELETE FROM documents WHERE kb = $1 AND NOT (external_id = ANY($2::text[]))',
            [kb, keep]
        );

        return result.rowCount ?? 0;
    }

    /**
     * Whether any document of the KB still has links extracted by a version older than
     * `linksVersion` — `0` for one indexed before links existed. Such a row is backfilled only
     * when the source lists it again, so the indexer lists everything while this holds.
     */
    public async hasLinksOlderThan(kb: string, linksVersion: number): Promise<boolean> {
        const { rows } = await this.postgres.query<{ stale: boolean }>(
            'SELECT EXISTS (SELECT 1 FROM documents WHERE kb = $1 AND links_version < $2) AS stale',
            [kb, linksVersion]
        );

        return rows[0].stale;
    }

    /**
     * Raises one stored document's links version to `linksVersion` without touching its links or
     * content. For a row the indexer cannot rewrite (its new content holds a NUL byte or
     * cannot be parsed): left at an older version, it would keep `hasLinksOlderThan` true and the knowledge base relisted in
     * full on every run. Its links stay those of the content it still holds.
     */
    public async markLinksVersion(kb: string, externalId: string, linksVersion: number): Promise<void> {
        await this.postgres.query(
            'UPDATE documents SET links_version = $3 WHERE kb = $1 AND external_id = $2 AND links_version < $3',
            [kb, externalId, linksVersion]
        );
    }

    /**
     * Whether any document of the KB still has chunks cut by a chunker older than
     * `chunksVersion` — `0` for one indexed before the version was recorded. Such a row is
     * re-chunked only when the source lists it again, so the indexer lists everything while this holds.
     */
    public async hasChunksOlderThan(kb: string, chunksVersion: number): Promise<boolean> {
        const { rows } = await this.postgres.query<{ stale: boolean }>(
            'SELECT EXISTS (SELECT 1 FROM documents WHERE kb = $1 AND chunks_version < $2) AS stale',
            [kb, chunksVersion]
        );

        return rows[0].stale;
    }

    /**
     * Raises one stored document's chunks version to `chunksVersion` without touching its chunks,
     * for a row the indexer cannot rewrite (see `markLinksVersion`). Its chunks stay those of the
     * content it still holds.
     */
    public async markChunksVersion(kb: string, externalId: string, chunksVersion: number): Promise<void> {
        await this.postgres.query(
            'UPDATE documents SET chunks_version = $3 WHERE kb = $1 AND external_id = $2 AND chunks_version < $3',
            [kb, externalId, chunksVersion]
        );
    }

    /** The document with this id in any of the given KBs — more than one when ids collide. */
    public async find(kbs: readonly string[], externalId: string): Promise<DocumentDTO[]> {
        const { rows } = await this.postgres.query(
            `SELECT ${DOCUMENT_COLUMNS} FROM documents d WHERE d.kb = ANY($1::text[]) AND d.external_id = $2 ORDER BY d.kb`,
            [kbs, externalId]
        );

        return Serializer.deserializeArray(rows, DocumentDTO);
    }

    /**
     * Documents of the given KBs in `(kb, externalId)` order, without their content: those whose
     * id starts with `prefix` and whose metadata or computed fields match `filter`, after `after`. Plain SQL over
     * `documents` — no chunks, no embeddings.
     */
    public async list(
        kbs: readonly string[],
        filter: MetadataFilter,
        prefix: string | null,
        after: DocumentListPosition | null,
        limit: number
    ): Promise<DocumentListItemDTO[]> {
        if (CommonUtils.isEmpty(kbs)) {
            return [];
        }

        const filterSql = PostgresSql.metadataFilterSql(filter, 6);
        const { rows } = await this.postgres.query(
            `SELECT d.kb, d.external_id, d.title, d.url, d.version, d.metadata, d.computed
             FROM documents d
             WHERE d.kb = ANY($1::text[])
               AND ($2::text IS NULL OR starts_with(d.external_id, $2::text))
               AND ($3::text IS NULL OR (d.kb, d.external_id) > ($3::text, $4::text))${filterSql.sql}
             ORDER BY d.kb, d.external_id
             LIMIT $5`,
            [kbs, prefix, after?.kb ?? null, after?.externalId ?? null, limit, ...filterSql.values]
        );

        return Serializer.deserializeArray(rows, DocumentListItemDTO);
    }

    /**
     * A document's outgoing links in the order written. A target exists when it is indexed now:
     * in the document's own knowledge base, or in one that `linkIds` gives the link's `kb:` id.
     * The target's knowledge base is resolved first, so the `(kb, external_id)` index serves the
     * lookup. `title` is the target's; `metadata` and `computed` only with `include`.
     */
    public async forwardLinks(
        kb: string,
        externalId: string,
        linkIds: readonly KnowledgeBaseLinkId[],
        include: LinkInclude = { metadata: false, computed: false }
    ): Promise<DocumentForwardLinkDTO[]> {
        const { rows } = await this.postgres.query(
            `SELECT l.target_kb, l.target, l.url, l.anchor, l.origin, l.state,
                    x.id IS NOT NULL AS target_exists, x.title${include.metadata ? ', x.metadata' : ''}${include.computed ? ', x.computed' : ''}
             FROM document_links l
             JOIN documents d ON d.id = l.source_document_id
             LEFT JOIN LATERAL (
                 SELECT t.id, t.title, t.metadata, t.computed FROM documents t
                 WHERE t.kb = COALESCE(
                           (SELECT m.kb FROM unnest($3::text[], $4::text[]) AS m(kb, link_id) WHERE m.link_id = l.target_kb LIMIT 1),
                           CASE WHEN l.target_kb IS NULL THEN d.kb END)
                   AND t.external_id = l.target
                 LIMIT 1
             ) x ON true
             WHERE d.kb = $1 AND d.external_id = $2
             ORDER BY l.id`,
            [kb, externalId, linkIds.map((entry) => entry.kb), linkIds.map((entry) => entry.linkId)]
        );

        return Serializer.deserializeArray(rows, DocumentForwardLinkDTO);
    }

    /**
     * The links pointing at a document: paths written in its own knowledge base, and `kb:` links
     * naming its `linkId`, from any knowledge base in `sources`. `title` is the linking document's;
     * `metadata` and `computed` only with `include`.
     */
    public async backlinks(
        kb: string,
        externalId: string,
        linkId: string,
        sources: readonly string[],
        include: LinkInclude = { metadata: false, computed: false }
    ): Promise<DocumentBacklinkDTO[]> {
        const { rows } = await this.postgres.query(
            `SELECT d.kb, d.external_id, l.anchor, l.origin, d.title${include.metadata ? ', d.metadata' : ''}${include.computed ? ', d.computed' : ''}
             FROM document_links l JOIN documents d ON d.id = l.source_document_id
             WHERE l.target = $2
               AND d.kb = ANY($4::text[])
               AND (l.target_kb = $3 OR (l.target_kb IS NULL AND l.state = 'internal' AND d.kb = $1))
             ORDER BY d.kb, d.external_id, l.id`,
            [kb, externalId, linkId, sources]
        );

        return Serializer.deserializeArray(rows, DocumentBacklinkDTO);
    }

    /** Those of `externalIds` that are not indexed in `kb`, in the order given. */
    public async missing(kb: string, externalIds: readonly string[]): Promise<string[]> {
        const { rows } = await this.postgres.query<{ id: string }>(
            `SELECT asked.id FROM unnest($2::text[]) WITH ORDINALITY AS asked(id, ord)
             WHERE NOT EXISTS (SELECT 1 FROM documents d WHERE d.kb = $1 AND d.external_id = asked.id)
             ORDER BY asked.ord`,
            [kb, externalIds]
        );

        return rows.map((row) => row.id);
    }

    /**
     * The documents that depend on one of `externalIds` of `kb`, directly or through others, those
     * asked about left out. Only links marked as dependencies are followed, backwards and across the
     * knowledge bases in `linkIds`; a target is matched as in {@link backlinks}. The walk collects
     * documents, not paths, so a cycle ends it. `metadata` only when `withMetadata`.
     */
    public async dependents(
        kb: string,
        externalIds: readonly string[],
        linkIds: readonly KnowledgeBaseLinkId[],
        withMetadata: boolean = false
    ): Promise<DocumentDependentDTO[]> {
        // `d` is the document the link `l` is written in, `t` the one it points at.
        const matches = `l.dependency AND l.target = t.external_id AND d.kb = ANY($1::text[])
                  AND CASE WHEN l.target_kb IS NULL THEN l.state = 'internal' AND t.kb = d.kb
                           ELSE t.kb IN (SELECT m.kb FROM unnest($1::text[], $2::text[]) AS m(kb, link_id) WHERE m.link_id = l.target_kb)
                      END`;
        const { rows } = await this.postgres.query(
            `WITH RECURSIVE affected(id) AS (
                 SELECT d.id FROM documents d WHERE d.kb = $3 AND d.external_id = ANY($4::text[])
                 UNION
                 SELECT d.id
                 FROM affected a
                 JOIN documents t ON t.id = a.id
                 JOIN document_links l ON l.target = t.external_id
                 JOIN documents d ON d.id = l.source_document_id
                 WHERE ${matches}
             )
             SELECT d.kb, d.external_id, d.title${withMetadata ? ', d.metadata' : ''},
                    jsonb_agg(DISTINCT jsonb_build_object('kb', t.kb, 'external_id', t.external_id)) AS depends_on
             FROM affected a
             JOIN documents d ON d.id = a.id
             JOIN document_links l ON l.source_document_id = d.id
             JOIN documents t ON t.external_id = l.target
             WHERE ${matches}
               AND t.id <> d.id
               AND t.id IN (SELECT id FROM affected)
               AND NOT (d.kb = $3 AND d.external_id = ANY($4::text[]))
             GROUP BY d.id
             ORDER BY d.kb, d.external_id`,
            [linkIds.map((entry) => entry.kb), linkIds.map((entry) => entry.linkId), kb, externalIds]
        );

        return Serializer.deserializeArray(rows, DocumentDependentDTO);
    }

    /**
     * Every scalar value under every key of the `metadata` and of the `computed` column, with the
     * documents of the given KBs holding it: one query per column. Objects, arrays and null are
     * skipped. The `metadata` rows come first, each column by key, then most documents first.
     */
    public async facets(kbs: readonly string[]): Promise<FacetValueDTO[]> {
        if (CommonUtils.isEmpty(kbs)) {
            return [];
        }

        const [metadata, computed] = await Promise.all([
            this.postgres.query(DocumentRepository.facetsSql('metadata'), [kbs]),
            this.postgres.query(DocumentRepository.facetsSql('computed'), [kbs])
        ]);

        return Serializer.deserializeArray([...metadata.rows, ...computed.rows], FacetValueDTO);
    }

    /**
     * The documents of the given KBs for the link graph, in `(kb, externalId)` order, without
     * their chunks and content. With `filter` only the documents that match it, see {@link graphFilterSql}.
     */
    public async graphNodes(kbs: readonly string[], filter: readonly GraphFilterGroup[] = []): Promise<DocumentGraphNodeDTO[]> {
        if (CommonUtils.isEmpty(kbs)) {
            return [];
        }

        const { rows } = await this.postgres.query(
            `SELECT d.kb, d.external_id, d.title, d.metadata, d.computed
             FROM documents d
             WHERE d.kb = ANY($1::text[]) AND ${DocumentRepository.graphFilterSql('$2')}
             ORDER BY d.kb, d.external_id`,
            [kbs, JSON.stringify(filter)]
        );

        return Serializer.deserializeArray(rows, DocumentGraphNodeDTO);
    }

    /**
     * The documents within `depth` links of one document, itself included, for the link graph: links
     * are followed both ways and across the given KBs, never through a document outside them. A
     * cycle is cut by the depth. Empty when the document is not indexed in `kb`. With `filter` the
     * walk is unchanged, but only the documents that match it stay, `start` always.
     */
    public async graphNeighbourhood(
        kbs: readonly string[],
        start: { readonly kb: string; readonly externalId: string },
        depth: number,
        linkIds: readonly KnowledgeBaseLinkId[],
        filter: readonly GraphFilterGroup[] = []
    ): Promise<DocumentGraphNodeDTO[]> {
        const { rows } = await this.postgres.query(
            `WITH RECURSIVE edges AS (
                 SELECT d.id AS a, t.id AS b
                 FROM document_links l
                 JOIN documents d ON d.id = l.source_document_id
                 JOIN documents t ON t.external_id = l.target
                  AND CASE WHEN l.target_kb IS NULL THEN t.kb = d.kb
                           ELSE t.kb IN (SELECT m.kb FROM unnest($3::text[], $4::text[]) AS m(kb, link_id) WHERE m.link_id = l.target_kb)
                      END
                 WHERE l.state <> 'external' AND d.kb = ANY($1::text[]) AND t.kb = ANY($1::text[])
             ), both_ways AS (
                 SELECT a, b FROM edges UNION SELECT b, a FROM edges
             ), walk(id, hops) AS (
                 SELECT d.id, 0 FROM documents d WHERE d.kb = $2 AND d.external_id = $5 AND d.kb = ANY($1::text[])
                 UNION
                 SELECT e.b, w.hops + 1 FROM walk w JOIN both_ways e ON e.a = w.id WHERE w.hops < $6
             )
             SELECT d.kb, d.external_id, d.title, d.metadata, d.computed
             FROM documents d
             WHERE d.id IN (SELECT id FROM walk)
               AND ((d.kb = $2 AND d.external_id = $5) OR ${DocumentRepository.graphFilterSql('$7')})
             ORDER BY d.kb, d.external_id`,
            [kbs, start.kb, linkIds.map((entry) => entry.kb), linkIds.map((entry) => entry.linkId), start.externalId, depth, JSON.stringify(filter)]
        );

        return Serializer.deserializeArray(rows, DocumentGraphNodeDTO);
    }

    /**
     * The links written in the documents of the given KBs, one row per (document, target) with
     * how many times it is linked. A target exists when it is indexed now, as in
     * {@link forwardLinks}; an external link's never does.
     */
    public async graphLinks(kbs: readonly string[], linkIds: readonly KnowledgeBaseLinkId[]): Promise<DocumentGraphLinkDTO[]> {
        if (CommonUtils.isEmpty(kbs)) {
            return [];
        }

        const { rows } = await this.postgres.query(
            `SELECT d.kb AS source_kb, d.external_id AS source_id, l.target_kb, l.target, l.state, count(*)::int AS count,
                    (l.state <> 'external' AND EXISTS (
                        SELECT 1 FROM documents t
                        WHERE t.external_id = l.target
                          AND CASE WHEN l.target_kb IS NULL THEN t.kb = d.kb
                                   ELSE t.kb IN (SELECT m.kb FROM unnest($2::text[], $3::text[]) AS m(kb, link_id) WHERE m.link_id = l.target_kb)
                              END
                    )) AS target_exists
             FROM document_links l JOIN documents d ON d.id = l.source_document_id
             WHERE d.kb = ANY($1::text[])
             GROUP BY d.kb, d.external_id, l.target_kb, l.target, l.state
             ORDER BY d.kb, d.external_id, l.target_kb NULLS FIRST, l.target`,
            [kbs, linkIds.map((entry) => entry.kb), linkIds.map((entry) => entry.linkId)]
        );

        return Serializer.deserializeArray(rows, DocumentGraphLinkDTO);
    }

    private async reconcileChunks(
        client: pg.PoolClient,
        documentId: string,
        tsConfig: string,
        title: string | null,
        chunks: readonly ChunkDTO[]
    ): Promise<void> {
        const { rows: old } = await client.query<{ id: string; hash: string }>(
            'SELECT id, hash FROM chunks WHERE document_id = $1 ORDER BY ord',
            [documentId]
        );
        const reusable = new Map<string, string[]>();

        for (const row of old) {
            reusable.set(row.hash, [...(reusable.get(row.hash) ?? []), row.id]);
        }

        const kept = new Set<string>();
        const fts = PostgresSql.ftsExpression('$6::regconfig', '$7', '$2', '$4');

        for (const chunk of chunks) {
            const reuse = reusable.get(chunk.hash)?.shift();

            if (CommonUtils.isUndefined(reuse)) {
                await client.query(
                    `INSERT INTO chunks (document_id, ord, heading, anchor, body, hash, fts)
                     VALUES ($8, $1, $2, $3, $4, $5, ${fts})`,
                    [chunk.ord, chunk.heading, chunk.anchor, chunk.body, chunk.hash, tsConfig, title, documentId]
                );
            } else {
                kept.add(reuse);
                await client.query(
                    `UPDATE chunks SET ord = $1, heading = $2, anchor = $3, body = $4, hash = $5, fts = ${fts}
                     WHERE id = $8`,
                    [chunk.ord, chunk.heading, chunk.anchor, chunk.body, chunk.hash, tsConfig, title, reuse]
                );
            }
        }

        const stale = old.map((row) => row.id).filter((id) => !kept.has(id));

        if (!CommonUtils.isEmpty(stale)) {
            await client.query('DELETE FROM chunks WHERE id = ANY($1::bigint[])', [stale]);
        }
    }

    /** Swaps the document's outgoing links for `links`. */
    private async replaceLinks(client: pg.PoolClient, documentId: string, links: readonly DocumentLinkDTO[]): Promise<void> {
        await client.query('DELETE FROM document_links WHERE source_document_id = $1', [documentId]);

        if (CommonUtils.isEmpty(links)) {
            return;
        }

        await client.query(
            `INSERT INTO document_links (source_document_id, target_kb, target, url, anchor, origin, state, dependency)
             SELECT $1, * FROM unnest($2::text[], $3::text[], $4::text[], $5::text[], $6::text[], $7::text[], $8::boolean[])`,
            [
                documentId,
                links.map((link) => link.targetKb),
                links.map((link) => link.target),
                links.map((link) => link.url),
                links.map((link) => link.anchor),
                links.map((link) => link.origin),
                links.map((link) => link.state),
                links.map((link) => link.dependency)
            ]
        );
    }

    /**
     * A condition on document `d`: it holds when every filter group (a JSON array of
     * `{ source, key, values }`, bound at `param`) is met, that is when the text of `source -> key`
     * is one of `values`. A document without the key meets none. No groups, no restriction.
     */
    private static graphFilterSql(param: string): string {
        return `NOT EXISTS (
                    SELECT 1 FROM jsonb_to_recordset(${param}::jsonb) AS g(source text, key text, "values" jsonb)
                    WHERE NOT COALESCE(
                        (CASE g.source WHEN 'metadata' THEN d.metadata ELSE d.computed END ->> g.key) IN (SELECT jsonb_array_elements_text(g."values")),
                        false
                    )
                )`;
    }

    /** The column is one of two literals, never input: an identifier cannot be a bind parameter. */
    private static facetsSql(column: 'metadata' | 'computed'): string {
        return `SELECT '${column}' AS source, e.key, e.value, count(*)::int AS count
                FROM documents d, jsonb_each_text(d.${column}) AS e
                WHERE d.kb = ANY($1::text[]) AND jsonb_typeof(d.${column} -> e.key) IN ('string', 'number', 'boolean')
                GROUP BY e.key, e.value
                ORDER BY e.key, count(*) DESC, e.value`;
    }

    private static sameDocument(stored: DocumentDTO, incoming: DocumentDTO): boolean {
        return stored.title === incoming.title &&
        stored.date === incoming.date &&
        stored.content === incoming.content &&
        DocumentRepository.stableJson(stored.metadata) === DocumentRepository.stableJson(incoming.metadata) &&
        DocumentRepository.stableJson(stored.computed) === DocumentRepository.stableJson(incoming.computed);
    }

    private static sameHashes(stored: readonly string[], chunks: readonly ChunkDTO[]): boolean {
        return stored.length === chunks.length && chunks.every((chunk, index) => chunk.hash === stored[index]);
    }

    /** JSON with object keys sorted — `jsonb` hands keys back in its own order. */
    private static stableJson(value: unknown): string {
        return JSON.stringify(value, (_key, inner: unknown) =>
            ObjectUtils.isPlainObject(inner) && !ArrayUtils.isArray(inner)
                ? Object.fromEntries(Object.entries(inner).sort(([a], [b]) => a.localeCompare(b)))
                : inner);
    }
}
