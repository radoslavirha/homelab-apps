import { createHash } from 'node:crypto';
import pg from 'pg';
import type { MetadataFilter } from '../../models/MetadataFilter.js';

/** The `documents` columns a filter matches: what the document says, and what its source derived. */
const FILTERED_COLUMNS = ['d.metadata', 'd.computed'] as const;

export class PostgresSql {
    /**
     * The full-text vector of one chunk, in the KB's own text search configuration: title and
     * heading path weighted `A`, the body `B`. Written by the indexer rather than a generated
     * column, because the configuration differs per knowledge base.
     *
     * Every argument is an SQL expression (a parameter placeholder or a column).
     */
    public static ftsExpression(tsConfig: string, title: string, heading: string, body: string): string {
        return `setweight(to_tsvector(${tsConfig}, coalesce(${title}, '') || ' ' || ${heading}), 'A')`
            + ` || setweight(to_tsvector(${tsConfig}, ${body}), 'B')`;
    }

    /** pgvector's text input form, `[0.1,0.2,…]`. */
    public static toVectorLiteral(vector: readonly number[]): string {
        return `[${vector.join(',')}]`;
    }

    /**
     * A model name as an SQL literal. Inlined rather than bound so the planner can match the
     * per-model partial HNSW index (`WHERE model = '…'`) — a parameter would not prove the match.
     * Model names come from configuration, and are escaped regardless.
     */
    public static modelLiteral(model: string): string {
        return pg.escapeLiteral(model);
    }

    /**
     * Name of a model's HNSW index. Postgres truncates identifiers at 63 bytes, so the readable part
     * is cut short and a hash of the full name and dimension keeps two models from colliding.
     */
    public static modelIndexName(model: string, dimensions: number): string {
        const digest = createHash('sha256').update(`${model}\u0000${dimensions}`).digest('hex').slice(0, 10);
        const readable = model.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 28);

        return `embeddings_hnsw_${readable}_${digest}`;
    }

    /**
     * `AND (…)` clauses for a metadata filter, numbered from `firstIndex`. A value matches a scalar
     * field equal to it or an array field containing it, in either `metadata` (what the document
     * says) or `computed` (what the source derived): `repos:homelab` finds notes that name the
     * repo and the docs mirrored from it, `area:notes` finds what lives under `<contentRoot>notes/`.
     */
    public static metadataFilterSql(filter: MetadataFilter, firstIndex: number): { sql: string; values: string[] } {
        const values: string[] = [];
        const clauses: string[] = [];

        for (const [key, accepted] of filter) {
            const alternatives = accepted.flatMap((value) => {
                values.push(JSON.stringify({ [key]: value }), JSON.stringify({ [key]: [value] }));

                const scalar = firstIndex + values.length - 2;

                return FILTERED_COLUMNS.flatMap((column) => [`${column} @> $${scalar}::jsonb`, `${column} @> $${scalar + 1}::jsonb`]);
            });

            clauses.push(` AND (${alternatives.join(' OR ')})`);
        }

        return { sql: clauses.join(''), values };
    }
}
