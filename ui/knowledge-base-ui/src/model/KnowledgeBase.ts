import type { KnowledgeBaseGit } from './KnowledgeBaseGit.js';
import type { KnowledgeBaseLayout } from './KnowledgeBaseLayout.js';
import type { KnowledgeBaseLevel } from './KnowledgeBaseLevel.js';
import type { KnowledgeBaseSource } from './KnowledgeBaseSource.js';

/** A knowledge base the caller may read. */
export interface KnowledgeBase {
    /** Config id: what the API's `kb` query takes. */
    readonly id: string;
    /** `kb.yaml` id: what graph nodes name. */
    readonly linkId: string;
    readonly level: KnowledgeBaseLevel;
    /** Unset when the content follows no convention. */
    readonly layout?: KnowledgeBaseLayout;
    readonly source: KnowledgeBaseSource;
    /** Only when `source` is `GIT`. */
    readonly git?: KnowledgeBaseGit;
}
