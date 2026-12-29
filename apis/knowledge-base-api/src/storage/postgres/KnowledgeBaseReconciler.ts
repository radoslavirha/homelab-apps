import type { BaseLogger } from '@radoslavirha/tsed-logger';
import type { ReconcileDrift, Reconciler } from '@radoslavirha/tsed-migrations';
import { CommonUtils } from '@radoslavirha/utils';
import type pg from 'pg';
import type { KnowledgeBaseConfig } from '../../models/config/KnowledgeBaseConfig.js';
import { LOCK_MIGRATE } from './AdvisoryLock.js';
import type { MigrationSession } from './MigrationSession.js';
import { PostgresSql } from './PostgresSql.js';

interface KnowledgeBaseRow {
    readonly source: string;
    readonly tsConfig: string;
    /** Whether the stored text search configuration is the configured one, compared as `regconfig`. */
    readonly sameTsConfig: boolean;
}

/**
 * One `knowledge_bases` row per configured knowledge base, with its `source` and text search
 * configuration. Adding a knowledge base is a config change and needs no release.
 *
 * `apply` writes a row only when it is missing or different. A knowledge base whose `tsConfig`
 * changed gets its full-text vectors rewritten, since the old ones were built in the old
 * language. `check` reports a missing row and a different `source` or `tsConfig`.
 *
 * Removing a knowledge base from configuration leaves its rows in place, unused.
 */
export class KnowledgeBaseReconciler implements Reconciler {
    public readonly name = 'knowledge-bases';

    public constructor(
        private readonly session: MigrationSession,
        private readonly knowledgeBases: readonly KnowledgeBaseConfig[],
        private readonly log: BaseLogger
    ) {}

    public async apply(): Promise<void> {
        await this.session.locked(LOCK_MIGRATE, async (client) => {
            for (const kb of this.knowledgeBases) {
                const row = await this.row(client, kb);

                if (!this.matches(kb, row)) {
                    await this.inTransaction(client, () => this.write(client, kb));
                }
            }
        });
    }

    public check(): Promise<ReconcileDrift[]> {
        return this.session.run(async (client) => {
            const drift: ReconcileDrift[] = [];

            for (const kb of this.knowledgeBases) {
                const row = await this.row(client, kb);

                if (CommonUtils.isUndefined(row)) {
                    drift.push({ subject: kb.id, detail: 'no knowledge_bases row' });
                    continue;
                }

                if (row.source !== kb.source) {
                    drift.push({ subject: kb.id, detail: `source is ${row.source}, configured ${kb.source}` });
                }

                if (!row.sameTsConfig) {
                    drift.push({ subject: kb.id, detail: `text search configuration is ${row.tsConfig}, configured ${kb.tsConfig}` });
                }
            }

            return drift;
        });
    }

    /** @throws when Postgres has no text search configuration of the configured name. */
    private async row(client: pg.Client, kb: KnowledgeBaseConfig): Promise<KnowledgeBaseRow | undefined> {
        const { rows } = await client.query<{ source: string; ts_config: string; same_ts_config: boolean }>(
            'SELECT source, ts_config::text AS ts_config, ts_config = $2::regconfig AS same_ts_config FROM knowledge_bases WHERE id = $1',
            [kb.id, kb.tsConfig]
        );

        if (CommonUtils.isEmpty(rows)) {
            return undefined;
        }

        const [row] = rows;

        return { source: row.source, tsConfig: row.ts_config, sameTsConfig: row.same_ts_config };
    }

    private matches(kb: KnowledgeBaseConfig, row: KnowledgeBaseRow | undefined): boolean {
        return CommonUtils.notUndefined(row) && row.source === kb.source && row.sameTsConfig;
    }

    /** The row and its rewritten vectors commit together, or a crash between would leave the old vectors under the new language for good. */
    private async inTransaction(client: pg.Client, work: () => Promise<void>): Promise<void> {
        await client.query('BEGIN');

        try {
            await work();
            await client.query('COMMIT');
        } catch (error) {
            // On a lost connection this fails too, and Postgres rolls back by itself. The first error is the reason.
            await client.query('ROLLBACK').catch(() => undefined);
            throw error;
        }
    }

    private async write(client: pg.Client, kb: KnowledgeBaseConfig): Promise<void> {
        const { rows } = await client.query<{ previous: string | null; current: string }>(
            `WITH previous AS (SELECT ts_config FROM knowledge_bases WHERE id = $1)
             INSERT INTO knowledge_bases (id, source, ts_config) VALUES ($1, $2, $3::regconfig)
             ON CONFLICT (id) DO UPDATE SET source = EXCLUDED.source, ts_config = EXCLUDED.ts_config
             RETURNING (SELECT ts_config::text FROM previous) AS previous, ts_config::text AS current`,
            [kb.id, kb.source, kb.tsConfig]
        );
        const [{ previous, current }] = rows;

        if (CommonUtils.notNull(previous) && previous !== current) {
            const result = await client.query(
                `UPDATE chunks c SET fts = ${PostgresSql.ftsExpression('k.ts_config', 'd.title', 'c.heading', 'c.body')}
                 FROM documents d JOIN knowledge_bases k ON k.id = d.kb
                 WHERE d.id = c.document_id AND d.kb = $1`,
                [kb.id]
            );

            this.log.info('Full-text configuration changed; chunk vectors rewritten.', {
                event: 'DB_MIGRATION',
                knowledgeBase: kb.id,
                from: previous,
                to: current,
                chunks: result.rowCount ?? 0
            });
        }
    }
}
