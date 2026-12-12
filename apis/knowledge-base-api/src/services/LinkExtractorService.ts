import { LinkParser, LinkResolver, type ResolvedLink } from '@radoslavirha/knowledge-base-links';
import { ArrayUtils, CommonUtils, StringUtils } from '@radoslavirha/utils';
import { ProviderScope, Scope, Service } from '@tsed/di';
import type { GitRootsConfig } from '../models/config/GitRoots.js';

/** Where in the document a link was written. */
export type LinkOrigin = 'body' | 'frontmatter:superseded_by';

/** One outgoing link of a document. */
export interface LinkEdge extends ResolvedLink {
    readonly origin: LinkOrigin;
}

export interface LinkExtractionInput {
    /** The document's read id: its path in the repository. */
    readonly id: string;
    /** The markdown without its frontmatter. */
    readonly body: string;
    readonly frontmatter: Readonly<Record<string, unknown>>;
    readonly roots: GitRootsConfig;
}

/**
 * Finds a document's outgoing links in its body and the frontmatter's `superseded_by`.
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
    public static readonly VERSION = 1;

    public extract({ id, body, frontmatter, roots }: LinkExtractionInput): LinkEdge[] {
        const edges = new Map<string, LinkEdge>();
        const add = (href: string, origin: LinkOrigin): void => {
            const link = LinkResolver.resolve(href, { id, roots });

            if (CommonUtils.notNull(link)) {
                const edge: LinkEdge = { ...link, origin };

                edges.set(JSON.stringify(edge), edge);
            }
        };

        for (const { url } of LinkParser.links(body)) {
            add(url, 'body');
        }

        const supersededBy = frontmatter['superseded_by'];

        if (CommonUtils.notNil(supersededBy)) {
            for (const href of ArrayUtils.toArray<unknown>(supersededBy)) {
                if (StringUtils.isString(href)) {
                    add(href, 'frontmatter:superseded_by');
                }
            }
        }

        return [...edges.values()];
    }
}
