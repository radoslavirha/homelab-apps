import { posix } from 'node:path';
import { ArrayUtils, CommonUtils, StringUtils } from '@radoslavirha/utils';
import { ProviderScope, Scope, Service } from '@tsed/di';
import type { Nodes } from 'mdast';
import type { GitRootsConfig } from '../models/config/GitRoots.js';
import { MarkdownParserService } from './MarkdownParserService.js';

/** What a link points at, as known at index time. Whether the target exists is asked at query time. */
export type LinkState = 'internal' | 'kb' | 'external' | 'outside-mirror';

/** Where in the document a link was written. */
export type LinkOrigin = 'body' | 'frontmatter:superseded_by';

/** One outgoing link of a document. */
export interface LinkEdge {
    /** The `kb.yaml` id a `kb:` link names; `null` for this knowledge base and for external links. */
    readonly targetKb: string | null;
    /** The target's read id; for an external link, the URL as written. */
    readonly target: string;
    /** The heading after `#`, without it; `null` when there is none (an external URL keeps its own). */
    readonly anchor: string | null;
    readonly origin: LinkOrigin;
    readonly state: LinkState;
}

export interface LinkExtractionInput {
    /** The document's read id: its path in the repository. */
    readonly id: string;
    /** The markdown without its frontmatter. */
    readonly body: string;
    readonly frontmatter: Readonly<Record<string, unknown>>;
    readonly roots: GitRootsConfig;
}

const SCHEME = /^[a-z][a-z0-9+.-]*:/i;
const KB_LINK = /^kb:([^/#?]+)\/([^#]+)(?:#(.*))?$/i;

/**
 * Finds a document's outgoing links and resolves each target by path work alone, without looking
 * anything up: markdown links, autolinks and link definitions of the body, and the frontmatter's
 * `superseded_by`. Images, code and links to a heading of the same document are not edges. The
 * same link written twice is one edge.
 */
@Service()
@Scope(ProviderScope.SINGLETON)
export class LinkExtractorService {
    /**
     * Stored with each document's links. Bump it when a change here alters what any document
     * yields: the next run that lists a document re-extracts its links even if it did not change.
     */
    public static readonly VERSION = 1;

    public constructor(private readonly parser: MarkdownParserService) {}

    public extract(input: LinkExtractionInput): LinkEdge[] {
        const edges = new Map<string, LinkEdge>();
        const add = (href: string, origin: LinkOrigin): void => {
            const edge = this.edge(href.trim(), origin, input);

            if (CommonUtils.notNull(edge)) {
                edges.set(JSON.stringify(edge), edge);
            }
        };

        for (const href of this.bodyLinks(input.body)) {
            add(href, 'body');
        }

        const supersededBy = input.frontmatter['superseded_by'];

        if (CommonUtils.notNil(supersededBy)) {
            for (const href of ArrayUtils.toArray<unknown>(supersededBy)) {
                if (StringUtils.isString(href)) {
                    add(href, 'frontmatter:superseded_by');
                }
            }
        }

        return [...edges.values()];
    }

    /** The URLs of the body's links and definitions, in document order. */
    private bodyLinks(body: string): string[] {
        const links: { url: string; definition?: string }[] = [];
        const linked = new Set<string>();
        const imaged = new Set<string>();
        const visit = (node: Nodes): void => {
            if (node.type === 'link') {
                links.push({ url: node.url });
            } else if (node.type === 'definition') {
                links.push({ url: node.url, definition: node.identifier });
            } else if (node.type === 'linkReference') {
                linked.add(node.identifier);
            } else if (node.type === 'imageReference') {
                imaged.add(node.identifier);
            }

            if ('children' in node) {
                node.children.forEach(visit);
            }
        };

        visit(this.parser.parse(body));

        // A definition only images use is an image's address, not a link.
        return links
            .filter(({ definition }) => CommonUtils.isUndefined(definition) || !imaged.has(definition) || linked.has(definition))
            .map(({ url }) => url);
    }

    /** The edge a link makes; `null` when it names no other document. */
    private edge(href: string, origin: LinkOrigin, input: LinkExtractionInput): LinkEdge | null {
        if (!StringUtils.isNotEmpty(href) || href.startsWith('#')) {
            return null;
        }

        const kb = KB_LINK.exec(href);

        if (CommonUtils.notNull(kb)) {
            return { targetKb: kb[1], target: this.decode(kb[2]), anchor: this.anchor(kb[3]), origin, state: 'kb' };
        }

        if (SCHEME.test(href) || href.startsWith('//')) {
            return { targetKb: null, target: href, anchor: null, origin, state: 'external' };
        }

        const [location, ...fragment] = href.split('#');
        const path = this.decode(location.split('?')[0]);

        if (!StringUtils.isNotEmpty(path)) {
            return null;
        }

        return { targetKb: null, ...this.resolve(path, input), anchor: this.anchor(fragment.join('#')), origin };
    }

    /**
     * A path against the document it is written in. `/` starts at the content root; in a mirrored
     * document it starts at that repository's folder, which no relative link may leave.
     */
    private resolve(path: string, { id, roots }: LinkExtractionInput): Pick<LinkEdge, 'target' | 'state'> {
        const mirror = this.mirrorFolder(id, roots);
        const target = path.startsWith('/')
            ? posix.join(mirror ?? roots.contentRoot, path)
            : posix.join(posix.dirname(id), path);
        const outside = CommonUtils.notNull(mirror) && !`${target}/`.startsWith(mirror);

        return { target, state: outside ? 'outside-mirror' : 'internal' };
    }

    /** `<mirrorRoot><repo>/` of a mirrored document; `null` for any other. */
    private mirrorFolder(id: string, { mirrorRoot }: GitRootsConfig): string | null {
        if (CommonUtils.isUndefined(mirrorRoot) || !id.startsWith(mirrorRoot)) {
            return null;
        }

        const [repository, ...rest] = id.slice(mirrorRoot.length).split('/');

        return CommonUtils.isEmpty(rest) ? mirrorRoot : `${mirrorRoot}${repository}/`;
    }

    private anchor(fragment: string | undefined): string | null {
        return CommonUtils.notUndefined(fragment) && StringUtils.isNotEmpty(fragment) ? this.decode(fragment) : null;
    }

    /** Percent-decoded; kept as written when it is not valid percent-encoding. */
    private decode(value: string): string {
        try {
            return decodeURIComponent(value);
        } catch {
            return value;
        }
    }
}
