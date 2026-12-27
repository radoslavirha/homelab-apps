import type { ContentType } from '../models/config/ContentType.enum.js';
import type { KnowledgeBaseLayoutKind } from '../models/config/KnowledgeBaseLayoutKind.enum.js';

/**
 * The settings a source declares itself at one revision. Every one is optional: what it leaves out
 * comes from the API config.
 */
export interface SourceSettings {
    readonly contentType?: ContentType;
    readonly layout?: KnowledgeBaseLayoutKind;
    readonly conventionsPath?: string;
    readonly skillsPath?: string;
    readonly contentRoot?: string;
    readonly mirrorRoot?: string;
    readonly exclude?: readonly string[];
    readonly extensions?: readonly string[];
    readonly linksExclude?: readonly string[];
    /** Only a source declares it: the API config has no fallback. */
    readonly impactKeys?: readonly string[];
}
