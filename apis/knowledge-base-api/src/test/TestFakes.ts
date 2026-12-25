import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import { type KnowledgeBaseSettings, KnowledgeBaseSettingsSchema } from '../models/config/KnowledgeBaseSettings.js';
import type { SourceDocument } from '../sources/SourceDocument.js';

/**
 * The stubbed embedder's vectors: 4 dimensions (as `config/test.json` declares), one per topic,
 * so a question about a topic lands nearest to the chunks about it — enough to prove the vector
 * leg ranks by meaning, without a model.
 */
const TOPICS: readonly RegExp[] = [/configmap|environment|env/gi, /traefik|port|probe/gi, /backup|longhorn|dump/gi];

export class TestFakes {
    public static vector(text: string): number[] {
        const counts = TOPICS.map((topic) => (text.match(topic) ?? []).length);
        const vector = [...counts, 0.1];
        const length = Math.hypot(...vector);

        return vector.map((value) => value / length);
    }

    /** The settings `kb`'s API config alone gives, as for a repository that declares none. */
    public static settings(kb: KnowledgeBaseConfig, overrides: Partial<KnowledgeBaseSettings> = {}): KnowledgeBaseSettings {
        const configured = KnowledgeBaseSettingsSchema.parse({ ...kb.git, contentType: kb.contentType, conventionsPath: kb.conventionsPath, linksExclude: kb.links.exclude });

        return { ...configured, layout: kb.layout, ...overrides };
    }

    /** An ordinary but long document. 1,500 sections fit a request's body and take well over 100 ms to parse. */
    public static longDocument(sections: number): string {
        return `# Long\n\n${'## Section\n\nSome text with a [link](b.md).\n\n'.repeat(sections)}`;
    }

    /** A source document; its url names the version, as a git permalink names the commit. */
    public static sourceDocument(externalId: string, content: string, extra: Partial<SourceDocument> = {}): SourceDocument {
        const version = extra.version ?? 'c1';

        return {
            externalId,
            title: extra.title ?? externalId,
            name: null,
            date: null,
            url: `https://example.test/blob/${version}/${externalId}`,
            content,
            version,
            metadata: {},
            computed: { area: externalId.split('/')[0] },
            ...extra
        };
    }
}
