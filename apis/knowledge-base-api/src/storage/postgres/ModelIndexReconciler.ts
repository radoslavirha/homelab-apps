import type { BaseLogger } from '@radoslavirha/tsed-logger';
import type { ReconcileDrift, Reconciler } from '@radoslavirha/tsed-migrations';
import { CommonUtils } from '@radoslavirha/utils';
import pg from 'pg';
import type { EmbeddingModelConfig } from '../../models/config/EmbeddingsConfig.js';
import { LOCK_MIGRATE } from './AdvisoryLock.js';
import type { MigrationSession } from './MigrationSession.js';
import { PostgresSql } from './PostgresSql.js';

interface ModelIndex {
    readonly name: string;
    readonly dimensions: number;
}

interface ModelIndexState {
    /** The model's index under its configured dimension, if there is one. */
    readonly current: ModelIndex | undefined;
    /** Its indexes under any other dimension: a `dimensions` corrected in configuration. */
    readonly stale: ModelIndex[];
}

/**
 * One partial HNSW index per configured embedding model, which no numbered migration can know.
 * Adding a model is a config change and needs no release.
 *
 * `apply` drops a model's index left under a dimension it no longer has (while no vector of that
 * size is stored) and creates the missing one; it touches nothing that already matches, so a run
 * on an up-to-date database takes no table lock. `check` reports a missing index and a stale one.
 *
 * Removing a model from configuration leaves its index in place, unused: cleaning up is a
 * deliberate act, not a side effect of a values edit.
 */
export class ModelIndexReconciler implements Reconciler {
    public readonly name = 'model-indexes';

    public constructor(
        private readonly session: MigrationSession,
        private readonly models: readonly EmbeddingModelConfig[],
        private readonly log: BaseLogger
    ) {}

    public async apply(): Promise<void> {
        await this.session.locked(LOCK_MIGRATE, async (client) => {
            for (const model of this.models) {
                const state = await this.state(client, model);

                await this.dropStale(client, model, state.stale);

                if (CommonUtils.isUndefined(state.current)) {
                    await this.create(client, model);
                }
            }
        });
    }

    public check(): Promise<ReconcileDrift[]> {
        return this.session.run(async (client) => {
            const drift: ReconcileDrift[] = [];

            for (const model of this.models) {
                const state = await this.state(client, model);

                if (CommonUtils.isUndefined(state.current)) {
                    drift.push({ subject: model.name, detail: `no HNSW index for ${model.dimensions} dimensions` });
                }

                for (const index of state.stale) {
                    drift.push({ subject: model.name, detail: `index ${index.name} is for ${index.dimensions} dimensions, configured ${model.dimensions}` });
                }
            }

            return drift;
        });
    }

    /** The model's indexes, found by their predicate: the name cannot tell (its readable part is cut at 28 characters). */
    private async state(client: pg.Client, model: EmbeddingModelConfig): Promise<ModelIndexState> {
        const { rows } = await client.query<{ name: string; definition: string }>(
            `SELECT c.relname AS name, pg_get_indexdef(i.indexrelid) AS definition
             FROM pg_index i JOIN pg_class c ON c.oid = i.indexrelid
             WHERE i.indrelid = 'embeddings'::regclass
               AND pg_get_expr(i.indpred, i.indrelid) = '(model = ' || quote_literal($1::text) || '::text)'`,
            [model.name]
        );
        const indexes = rows.map((row) => ({ name: row.name, dimensions: Number(/vector\((\d+)\)/.exec(row.definition)?.[1]) }));

        return {
            current: indexes.find((index) => index.dimensions === model.dimensions),
            stale: indexes.filter((index) => index.dimensions !== model.dimensions)
        };
    }

    /**
     * The search query must cast with the same dimension and filter on the same literal model
     * name, or the planner cannot use this index. `IF NOT EXISTS` covers a reconcile that raced
     * this one before the advisory lock existed (an older release migrating at boot).
     */
    private async create(client: pg.Client, model: EmbeddingModelConfig): Promise<void> {
        await client.query(
            `CREATE INDEX IF NOT EXISTS ${PostgresSql.modelIndexName(model.name, model.dimensions)} ON embeddings ` +
            `USING hnsw ((embedding::vector(${model.dimensions})) vector_cosine_ops) ` +
            `WHERE model = ${PostgresSql.modelLiteral(model.name)}`
        );
        this.log.info('Created the index of an embedding model.', { event: 'DB_MIGRATION', model: model.name, dimensions: model.dimensions });
    }

    /**
     * Left in place, an index under the old dimension would cast every new vector to the old size
     * and fail every insert. Vectors of another size still stored under the model's name are a
     * different case: a model's dimensions cannot change under one name, so this fails and says
     * what to do.
     */
    private async dropStale(client: pg.Client, model: EmbeddingModelConfig, stale: readonly ModelIndex[]): Promise<void> {
        if (CommonUtils.isEmpty(stale)) {
            return;
        }

        const { rows: [{ stored }] } = await client.query<{ stored: boolean }>(
            'SELECT EXISTS (SELECT 1 FROM embeddings WHERE model = $1 AND vector_dims(embedding) <> $2) AS stored',
            [model.name, model.dimensions]
        );

        if (stored) {
            throw new Error(
                `Embedding model ${model.name} is configured with ${model.dimensions} dimensions, but vectors of another ` +
                `size are stored under that name (index ${stale.map((index) => index.name).join(', ')}). A model's dimensions ` +
                `cannot change under one name: add it as a new model entry, or delete its vectors ` +
                `(DELETE FROM embeddings WHERE model = ${PostgresSql.modelLiteral(model.name)}) then migrate again.`
            );
        }

        for (const index of stale) {
            await client.query(`DROP INDEX ${pg.escapeIdentifier(index.name)}`);
            this.log.warn('Dropped the index of a model under a dimension it no longer has.', {
                event: 'DB_MIGRATION',
                model: model.name,
                index: index.name,
                dimensions: model.dimensions
            });
        }
    }
}
