import type { GraphModel } from '../model/GraphModel.js';
import type { GraphNode } from '../model/GraphNode.js';

/** What a link of a previewed document does; `text` is a link the preview cannot follow. */
export type PreviewLink =
    | { readonly kind: 'document'; readonly node: GraphNode }
    | { readonly kind: 'external' }
    | { readonly kind: 'anchor' }
    | { readonly kind: 'text' };

/**
 * The links inside a previewed document. A path or a `kb:` link is resolved to a graph node the way
 * knowledge-base-api resolves it when it builds the graph, so that none of them navigates the app.
 */
export class PreviewLinks {
    private static readonly EXTERNAL = /^(?:https?:)?\/\//i;
    private static readonly SCHEME = /^[a-z][a-z0-9+.-]*:/i;
    private static readonly KB_LINK = /^kb:([^/#?]+)\/([^#]+)(?:#.*)?$/i;

    /** What `href`, written in the document of `source`, does. */
    public resolve(href: string, source: GraphNode, graph: GraphModel): PreviewLink {
        if (href.startsWith('#')) {
            return { kind: 'anchor' };
        }
        if (PreviewLinks.EXTERNAL.test(href)) {
            return { kind: 'external' };
        }
        const id = this.nodeId(href, source, graph);
        const matches = graph.nodes.filter(node => node.id === id);
        const document = matches.find(node => node.kind === 'doc');
        // The API follows no relative link out of a mirrored repository, even to an indexed document.
        if (document === undefined || matches.some(node => node.reason === 'outside-mirror')) {
            return { kind: 'text' };
        }
        return { kind: 'document', node: document };
    }

    /** The element of the rendered document that `#…` names: by id, else by its heading's slug. */
    public anchorTarget(rendered: Element, href: string): Element | undefined {
        const anchor = this.decode(href.slice(1));
        const byId = [...rendered.querySelectorAll('[id]')].find(element => element.id === anchor);
        if (byId !== undefined) {
            return byId;
        }
        // As GitHub names headings: a repeated one gets `-1`, `-2`, ….
        const seen = new Map<string, number>();
        return [...rendered.querySelectorAll('h1, h2, h3, h4, h5, h6')].find(heading => {
            const slug = (heading.textContent ?? '').toLowerCase().replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, '').replace(/ /g, '-');
            const count = seen.get(slug) ?? 0;
            seen.set(slug, count + 1);
            return (count === 0 ? slug : `${slug}-${count}`) === anchor;
        });
    }

    private nodeId(href: string, source: GraphNode, graph: GraphModel): string | undefined {
        const kbLink = PreviewLinks.KB_LINK.exec(href);
        if (kbLink !== null) {
            return `kb:${kbLink[1]}/${this.decode(kbLink[2]!)}`;
        }
        if (PreviewLinks.SCHEME.test(href) || source.docId === undefined) {
            return undefined;
        }
        const path = this.decode(href.split('#')[0]!.split('?')[0]!);
        if (path.length === 0 || path.endsWith('/')) {
            return undefined;
        }
        const prefix = `kb:${source.kb}/`;
        if (!path.startsWith('/')) {
            const folder = source.docId.slice(0, source.docId.lastIndexOf('/') + 1);
            return `${prefix}${this.join(`${folder}${path}`)}`;
        }
        const contentRoot = graph.knowledgeBases.find(({ linkId }) => linkId === source.kb)?.git?.contentRoot ?? '';
        return source.docId.startsWith(contentRoot)
            ? `${prefix}${this.join(`${contentRoot}/${path}`)}`
            : this.mirroredId(this.join(path), source, graph);
    }

    /**
     * `/` in a mirrored document starts at its repository's folder, which the API does not tell. The
     * graph does: the target is the one this document links to under a folder that holds it.
     */
    private mirroredId(path: string, source: GraphNode, graph: GraphModel): string | undefined {
        const prefix = `kb:${source.kb}/`;
        return graph.edges.find(edge => {
            if (edge.source !== source.id || !edge.target.startsWith(prefix) || !edge.target.endsWith(`/${path}`)) {
                return false;
            }
            return source.docId!.startsWith(edge.target.slice(prefix.length, -path.length));
        })?.target;
    }

    /** The path without `.`, `..` and empty segments; a `..` above the root stays and matches nothing. */
    private join(path: string): string {
        const segments: string[] = [];
        for (const segment of path.split('/')) {
            if (segment === '..' && segments.length > 0 && segments.at(-1) !== '..') {
                segments.pop();
            } else if (segment !== '' && segment !== '.') {
                segments.push(segment);
            }
        }
        return segments.join('/');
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
