import { LinkParser, LinkResolver, type ResolvedLink } from '@radoslavirha/knowledge-base-links';
import { ArrayUtils, CommonUtils, StringUtils } from '@radoslavirha/utils';
import { ProviderScope, Scope, Service } from '@tsed/di';
import { WikiLink } from '../markdown/WikiLink.js';
import type { GitRootsConfig } from '../models/config/GitRoots.js';

/** Where in the document a link was written. */
export type LinkOrigin = 'body' | `frontmatter:${string}`;

/** One outgoing link of a document. */
export interface LinkEdge extends ResolvedLink {
    readonly origin: LinkOrigin;
    /** Whether it is written under one of the knowledge base's `impact.keys`: the document depends on the target. */
    readonly dependency: boolean;
}

export interface LinkExtractionInput {
    /** The document's read id: its path in the repository. */
    readonly id: string;
    /** The markdown without its frontmatter. */
    readonly body: string;
    readonly frontmatter: Readonly<Record<string, unknown>>;
    readonly roots: GitRootsConfig;
    /** The frontmatter keys that name the documents this one depends on. */
    readonly impactKeys: readonly string[];
}

/** The key whose links are read in every knowledge base. */
const SUPERSEDED_BY = 'superseded_by';

/**
 * Finds a document's outgoing links in its body, the frontmatter's `superseded_by` and the keys the
 * knowledge base declares as dependencies, which may also hold wiki links (`[[folder/doc]]`).
 * `@radoslavirha/knowledge-base-links` parses the markdown and resolves each target. Links that
 * name no other document are not edges. The same link written twice is one edge.
 */
@Service()
@Scope(ProviderScope.SINGLETON)
export class LinkExtractorService {
    /**
     * Stored with each document's links. Bump it when a change here alters what any document
     * yields: the next run that lists a document re-extracts its links even if it did not change.
     * An update of `@radoslavirha/knowledge-base-links` is such a change.
     */
    public static readonly VERSION = 2;

    public extract({ id, body, frontmatter, roots, impactKeys }: LinkExtractionInput): LinkEdge[] {
        const edges = new Map<string, LinkEdge>();
        const add = (href: string, origin: LinkOrigin, dependency: boolean): void => {
            const link = LinkResolver.resolve(href, { id, roots });

            if (CommonUtils.notNull(link)) {
                const edge: LinkEdge = { ...link, origin, dependency };

                edges.set(JSON.stringify(edge), edge);
            }
        };

        for (const { url } of LinkParser.links(body)) {
            add(url, 'body', false);
        }

        for (const key of impactKeys) {
            for (const value of this.values(frontmatter, key)) {
                add(WikiLink.toHref(value) ?? value, `frontmatter:${key}`, true);
            }
        }

        if (!impactKeys.includes(SUPERSEDED_BY)) {
            for (const value of this.values(frontmatter, SUPERSEDED_BY)) {
                add(value, `frontmatter:${SUPERSEDED_BY}`, false);
            }
        }

        return [...edges.values()];
    }

    /** The strings under a key that holds one or a list. */
    private values(frontmatter: Readonly<Record<string, unknown>>, key: string): string[] {
        return ArrayUtils.toArray<unknown>(frontmatter[key]).filter((value) => StringUtils.isString(value));
    }
}
