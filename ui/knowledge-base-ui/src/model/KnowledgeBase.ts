import type { KnowledgeBaseLevel } from './KnowledgeBaseLevel.js';

/** A knowledge base the caller may read. */
export interface KnowledgeBase {
    /** Config id: what the API's `kb` query takes. */
    readonly id: string;
    /** `kb.yaml` id: what graph nodes name. */
    readonly linkId: string;
    readonly level: KnowledgeBaseLevel;
    /** `owner/name`; unset for a source that is not a repository, as are `branch` and `webUrl`. */
    readonly repository?: string;
    readonly branch?: string;
    readonly contentRoot?: string;
    readonly mirrorRoot?: string;
    readonly webUrl?: string;
}
