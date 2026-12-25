import { CommonUtils, MappingUtils } from '@radoslavirha/utils';
import { Injectable, ProviderScope, Scope } from '@tsed/di';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import type { KnowledgeBaseLayout } from '../models/config/KnowledgeBaseLayout.enum.js';
import type { KnowledgeBaseRole } from '../models/config/KnowledgeBaseRole.enum.js';
import { KnowledgeBaseGitSummary } from '../models/KnowledgeBaseGitSummary.js';
import { KnowledgeBasesGetResponse } from '../models/KnowledgeBasesGetResponse.js';
import { KnowledgeBaseSummary } from '../models/KnowledgeBaseSummary.js';
import type { SourceRepository } from '../sources/SourceRepository.js';
import { SourceRoot } from '../sources/SourceRoot.enum.js';
import type { SourceRootPrefixes } from '../sources/SourceRootPrefixes.js';

export interface ReadableKnowledgeBase {
    readonly config: KnowledgeBaseConfig;
    readonly linkId: string;
    /** The highest level the caller holds. */
    readonly level: KnowledgeBaseRole;
    /** The roots of the KB's source, by id prefix; empty for a source without roots. */
    readonly roots: SourceRootPrefixes;
    /** The rule set applied to the content; absent for none. */
    readonly layout?: KnowledgeBaseLayout;
    /** `null` for a source that is not a repository, or when it could not be looked up. */
    readonly repository: SourceRepository | null;
}

/** The readable knowledge bases to the `GET /knowledge-bases` response. Read-only. */
@Injectable()
@Scope(ProviderScope.SINGLETON)
export class KnowledgeBaseMapper extends MappingUtils {
    public toResponse(knowledgeBases: readonly ReadableKnowledgeBase[]): KnowledgeBasesGetResponse {
        return CommonUtils.buildModelStrict(KnowledgeBasesGetResponse, {
            knowledgeBases: knowledgeBases.map((knowledgeBase) => this.toSummary(knowledgeBase))
        });
    }

    private toSummary({ config, linkId, level, roots, layout, repository }: ReadableKnowledgeBase): KnowledgeBaseSummary {
        return CommonUtils.buildModelStrict(KnowledgeBaseSummary, {
            id: config.id,
            linkId,
            level,
            layout,
            source: config.source,
            git: CommonUtils.isNull(repository) ? undefined : this.toGit(repository, roots)
        });
    }

    private toGit({ webUrl, branch }: SourceRepository, roots: SourceRootPrefixes): KnowledgeBaseGitSummary {
        return CommonUtils.buildModelStrict(KnowledgeBaseGitSummary, { webUrl, branch, contentRoot: roots[SourceRoot.Content] });
    }
}
