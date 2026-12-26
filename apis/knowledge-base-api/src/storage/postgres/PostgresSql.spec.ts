import { describe, expect, it } from 'vitest';
import { PostgresSql } from './PostgresSql.js';

describe('sql', () => {
    it('names a model\'s index within Postgres\'s 63 bytes, distinct per model and dimension', () => {
        const long = PostgresSql.modelIndexName('a-very-long-model-name-from-some-registry/with:a-tag-1.5', 768);

        expect(long.length).toBeLessThanOrEqual(63);
        expect(PostgresSql.modelIndexName('m:1', 768)).not.toBe(PostgresSql.modelIndexName('m:1', 1024));
        expect(PostgresSql.modelIndexName('embeddinggemma:300m', 768)).toMatch(/^embeddings_hnsw_embeddinggemma_300m_[0-9a-f]{10}$/);
    });

    it('escapes a model name as an SQL literal', () => {
        expect(PostgresSql.modelLiteral("it's")).toBe("'it''s'");
    });

    it('writes a vector in pgvector\'s text form', () => {
        expect(PostgresSql.toVectorLiteral([0.5, -1, 2])).toBe('[0.5,-1,2]');
    });

    it('weights title and heading A and the body B', () => {
        expect(PostgresSql.ftsExpression('$1', 't', 'h', 'b')).toBe("setweight(to_tsvector($1, coalesce(t, '') || ' ' || h), 'A') || setweight(to_tsvector($1, b), 'B')");
    });

    describe('metadataFilterSql', () => {
        it('ORs the values of one key, ANDs the keys, and matches scalars and array members alike, in metadata or computed', () => {
            const { sql, values } = PostgresSql.metadataFilterSql(new Map([['area', ['raw', 'work']], ['repos', ['homelab']]]), 4);

            expect(sql).toBe(
                ' AND (d.metadata @> $4::jsonb OR d.metadata @> $5::jsonb OR d.computed @> $4::jsonb OR d.computed @> $5::jsonb' +
                ' OR d.metadata @> $6::jsonb OR d.metadata @> $7::jsonb OR d.computed @> $6::jsonb OR d.computed @> $7::jsonb)' +
                ' AND (d.metadata @> $8::jsonb OR d.metadata @> $9::jsonb OR d.computed @> $8::jsonb OR d.computed @> $9::jsonb)'
            );
            expect(values).toEqual([
                '{"area":"raw"}',
                '{"area":["raw"]}',
                '{"area":"work"}',
                '{"area":["work"]}',
                '{"repos":"homelab"}',
                '{"repos":["homelab"]}'
            ]);
        });
    });
});
