import { CommonUtils, MappingUtils } from '@radoslavirha/utils';
import { Injectable, ProviderScope, Scope } from '@tsed/di';
import type { EmbeddingModelConfig } from '../models/config/EmbeddingsConfig.js';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import type { KnowledgeBaseLayout } from '../models/config/KnowledgeBaseLayout.enum.js';
import type { RunOutcome } from '../models/RunOutcome.enum.js';
import { AreaCount } from '../models/AreaCount.js';
import { IndexerStatus } from '../models/IndexerStatus.js';
import { KnowledgeBaseStatus } from '../models/KnowledgeBaseStatus.js';
import { LastRunStatus } from '../models/LastRunStatus.js';
import { ModelStatus } from '../models/ModelStatus.js';
import { RulesErrorStatus } from '../models/RulesErrorStatus.js';
import { RulesMappingStatus } from '../models/RulesMappingStatus.js';
import { RulesStatus } from '../models/RulesStatus.js';
import type { KnowledgeBaseRules } from '../rules/KnowledgeBaseRules.js';
import { SourceRoot } from '../sources/SourceRoot.enum.js';
import type { SourceRootPrefixes } from '../sources/SourceRootPrefixes.js';
import { StatusGetResponse } from '../models/StatusGetResponse.js';
import type { KnowledgeBaseDTO } from '../storage/postgres/dto/KnowledgeBaseDTO.js';
import type { KnowledgeBaseStatsDTO } from '../storage/postgres/dto/KnowledgeBaseStatsDTO.js';

export interface KnowledgeBaseState {
    readonly config: KnowledgeBaseConfig;
    /** The roots of the KB's source, by id prefix; empty for a source without roots. */
    readonly roots: SourceRootPrefixes;
    /** The rule set applied to the content; absent for none. */
    readonly layout?: KnowledgeBaseLayout;
    /** Undefined until the first boot has written the row. */
    readonly row: KnowledgeBaseDTO | undefined;
    readonly stats: KnowledgeBaseStatsDTO;
    readonly models: readonly EmbeddingModelConfig[];
    /** At the stored cursor; `null` before the first run. */
    readonly rules: KnowledgeBaseRules | null;
}

/** Index state to the `GET /status` response. Read-only. */
@Injectable()
@Scope(ProviderScope.SINGLETON)
export class StatusMapper extends MappingUtils {
    public toResponse(indexer: { enabled: boolean; intervalMs: number; running: boolean }, states: readonly KnowledgeBaseState[]): StatusGetResponse {
        return CommonUtils.buildModelStrict(StatusGetResponse, {
            indexer: CommonUtils.buildModelStrict(IndexerStatus, indexer),
            knowledgeBases: states.map((state) => this.toKnowledgeBase(state))
        });
    }

    public toRules(rules: KnowledgeBaseRules): RulesStatus {
        return CommonUtils.buildModelStrict(RulesStatus, {
            commit: rules.revision,
            config: rules.config,
            enabled: rules.enabled,
            mappings: rules.mappings.map((mapping) => CommonUtils.buildModelStrict(RulesMappingStatus, {
                file: mapping.file,
                appliesTo: [...mapping.appliesTo],
                enabled: mapping.enabled,
                loaded: rules.validators.has(mapping.file)
            })),
            errors: rules.errors.map((error) => CommonUtils.buildModelStrict(RulesErrorStatus, { file: error.file, message: error.message }))
        });
    }

    public toKnowledgeBase({ config, roots, layout, row, stats, models, rules }: KnowledgeBaseState): KnowledgeBaseStatus {
        const embedded = new Map(stats.embedded.map((entry) => [entry.model, entry.chunks]));

        return CommonUtils.buildModelStrict(KnowledgeBaseStatus, {
            id: config.id,
            source: config.source,
            contentRoot: roots[SourceRoot.Content] ?? null,
            mirrorRoot: roots[SourceRoot.Mirror] ?? null,
            layout: layout ?? null,
            cursor: row?.cursor ?? null,
            rules: CommonUtils.isNull(rules) ? null : this.toRules(rules),
            lastRun: CommonUtils.isNil(row?.lastRunStartedAt) ? null : CommonUtils.buildModelStrict(LastRunStatus, {
                startedAt: row.lastRunStartedAt,
                finishedAt: row.lastRunFinishedAt,
                outcome: row.lastRunOutcome as RunOutcome | null,
                error: row.lastRunError
            }),
            lastSuccessAt: row?.lastSuccessAt ?? null,
            documents: stats.documents,
            chunks: stats.chunks,
            areas: stats.areas.map((area) => CommonUtils.buildModelStrict(AreaCount, area)),
            models: config.models.map((name, index) => {
                const count = embedded.get(name) ?? 0;

                return CommonUtils.buildModelStrict(ModelStatus, {
                    name,
                    dimensions: models.find((model) => model.name === name)?.dimensions ?? 0,
                    active: index === 0,
                    embedded: count,
                    pending: Math.max(0, stats.chunks - count)
                });
            })
        });
    }
}
