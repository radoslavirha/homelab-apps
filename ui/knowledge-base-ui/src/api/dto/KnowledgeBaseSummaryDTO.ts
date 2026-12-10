import type { KnowledgeBaseLevel } from '../../model/KnowledgeBaseLevel.js';

export interface KnowledgeBaseSummaryDTO {
    id: string;
    linkId: string;
    level: KnowledgeBaseLevel;
    repository: string | null;
    branch: string | null;
    contentRoot: string | null;
    mirrorRoot: string | null;
    webUrl: string | null;
}
