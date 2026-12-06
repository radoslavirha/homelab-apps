import { KnowledgeBaseSource } from './KnowledgeBaseSource.enum.js';

/** What a source offers; config that needs a capability is refused for a source without it. */
export interface KnowledgeBaseSourceCapability {
    /** Documents have paths, so path rules such as a `layout` can apply. */
    readonly paths: boolean;
}

/** The capabilities of each source, checked at boot. A new source adds one entry. */
export class KnowledgeBaseSourceCapabilities {
    private static readonly MAP: Readonly<Record<KnowledgeBaseSource, KnowledgeBaseSourceCapability>> = {
        [KnowledgeBaseSource.Git]: { paths: true }
    };

    public static of(source: KnowledgeBaseSource): KnowledgeBaseSourceCapability {
        return KnowledgeBaseSourceCapabilities.MAP[source];
    }
}
