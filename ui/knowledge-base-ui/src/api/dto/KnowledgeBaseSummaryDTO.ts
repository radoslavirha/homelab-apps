import type { KnowledgeBaseLayout } from '../../model/KnowledgeBaseLayout.js';
import type { KnowledgeBaseLevel } from '../../model/KnowledgeBaseLevel.js';
import type { KnowledgeBaseSource } from '../../model/KnowledgeBaseSource.js';
import type { KnowledgeBaseGitSummaryDTO } from './KnowledgeBaseGitSummaryDTO.js';

export interface KnowledgeBaseSummaryDTO {
    id: string;
    linkId: string;
    level: KnowledgeBaseLevel;
    layout?: KnowledgeBaseLayout;
    source: KnowledgeBaseSource;
    /** Only when `source` is `GIT`. */
    git?: KnowledgeBaseGitSummaryDTO;
}
