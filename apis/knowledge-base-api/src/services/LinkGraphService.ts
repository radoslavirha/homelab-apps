import { CommonUtils, StringUtils } from '@radoslavirha/utils';
import { ProviderScope, Scope, Service } from '@tsed/di';
import type { DeadLinkReason } from '../models/DocumentForwardLink.js';
import type { GraphNodeKind } from '../models/GraphNode.js';
import type { DocumentGraphLinkDTO } from '../storage/postgres/dto/DocumentGraphLinkDTO.js';
import type { DocumentGraphNodeDTO } from '../storage/postgres/dto/DocumentGraphNodeDTO.js';
import type { KnowledgeBaseLinkId } from '../storage/postgres/DocumentRepository.js';
import { FrontmatterService } from './FrontmatterService.js';

/** What a graph node carries besides its id; a `doc` node all of it, the others what applies to them. */
export interface LinkGraphNode {
    readonly id: string;
    readonly kind: GraphNodeKind;
    readonly kb?: string;
    readonly docId?: string;
    readonly title?: string | null;
    readonly type?: string | null;
    readonly area?: string | null;
    readonly in?: number;
    readonly out?: number;
    readonly external?: number;
    readonly reason?: DeadLinkReason;
    readonly metadata?: Record<string, unknown>;
    readonly computed?: Record<string, unknown>;
    readonly snippet?: string;
}

export interface LinkGraphEdge {
    readonly source: string;
    readonly target: string;
    readonly count: number;
}

export interface LinkGraph {
    readonly nodes: LinkGraphNode[];
    readonly links: LinkGraphEdge[];
    readonly orphans: string[];
    readonly hubs: { readonly id: string; readonly in: number }[];
}

export interface LinkGraphInput {
    /** The documents of the knowledge bases in scope. */
    readonly nodes: readonly DocumentGraphNodeDTO[];
    /** The links written in those documents. */
    readonly links: readonly DocumentGraphLinkDTO[];
    /** The links written in the documents of knowledge bases the caller may not read. */
    readonly hiddenLinks: readonly DocumentGraphLinkDTO[];
    /** The link id of every served knowledge base. */
    readonly linkIds: readonly KnowledgeBaseLinkId[];
    /** Config ids of the knowledge bases in scope. */
    readonly scope: readonly string[];
    /** Config ids of the served knowledge bases the caller may not read. */
    readonly hidden: readonly string[];
    readonly include: { readonly metadata: boolean; readonly snippet: boolean; readonly external: boolean };
}

const HUBS = 10;
const SNIPPET_LENGTH = 200;
const HEADING = /^#{1,6}\s/;

type Doc = { -readonly [K in keyof LinkGraphNode]: LinkGraphNode[K] };

/**
 * Builds the link graph out of what the repository read: one node per document in scope, one per
 * link target that is not there, one per knowledge base the caller may not read and, with
 * `include.external`, one per URL the documents link to. A link to a document of a readable
 * knowledge base outside the scope is left out. A link to the document itself is none. A link to
 * a URL counts in no document's degrees. Everything is asked once, no document is parsed except for a snippet.
 */
@Service()
@Scope(ProviderScope.SINGLETON)
export class LinkGraphService {
    public constructor(private readonly frontmatter: FrontmatterService) {}

    public build(input: LinkGraphInput): LinkGraph {
        const linkIdOf = new Map(input.linkIds.map((entry) => [entry.kb, entry.linkId]));
        const kbOf = new Map<string, string>();

        for (const entry of input.linkIds) {
            if (!kbOf.has(entry.linkId)) {
                kbOf.set(entry.linkId, entry.kb);
            }
        }

        const scope = new Set(input.scope);
        const hidden = new Set(input.hidden);
        const docs = new Map<string, Doc>();
        const others = new Map<string, LinkGraphNode>();
        const urls = new Set<string>();
        const edges = new Map<string, { source: string; target: string; count: number }>();
        const edge = (source: string, target: string, count: number): void => {
            if (source === target) {
                return;
            }

            const key = `${source}\u0000${target}`;
            const known = edges.get(key);

            if (CommonUtils.isUndefined(known)) {
                edges.set(key, { source, target, count });
            } else {
                known.count += count;
            }
        };
        const missing = (kb: string, docId: string, reason: DeadLinkReason): string => {
            const id = LinkGraphService.nodeId(kb, docId);

            others.set(id, { id, kind: 'missing', kb, docId, reason });

            return id;
        };
        const hide = (kb: string): string => {
            const id = `kb:${kb}`;

            others.set(id, { id, kind: 'hidden', kb });

            return id;
        };

        for (const row of input.nodes) {
            const kb = linkIdOf.get(row.kb)!;
            const id = LinkGraphService.nodeId(kb, row.externalId);

            docs.set(id, this.doc(id, kb, row, input.include));
        }

        for (const link of input.links) {
            const ownLink = linkIdOf.get(link.sourceKb)!;
            const source = docs.get(LinkGraphService.nodeId(ownLink, link.sourceId));

            if (CommonUtils.isUndefined(source)) {
                continue;
            }

            if (link.state === 'external') {
                source.external = (source.external ?? 0) + link.count;

                if (input.include.external) {
                    urls.add(link.target);
                    edge(source.id, link.target, link.count);
                }

                continue;
            }

            let target: string | null;

            if (link.state === 'outside-mirror') {
                target = missing(ownLink, link.target, 'outside-mirror');
            } else {
                const targetLink = link.targetKb ?? ownLink;
                const targetKb = CommonUtils.isNull(link.targetKb) ? link.sourceKb : kbOf.get(targetLink);

                if (CommonUtils.isUndefined(targetKb)) {
                    target = missing(targetLink, link.target, 'unknown-kb');
                } else if (hidden.has(targetKb)) {
                    target = hide(targetLink);
                } else if (!scope.has(targetKb)) {
                    target = link.targetExists ? null : missing(targetLink, link.target, 'missing');
                } else {
                    const id = LinkGraphService.nodeId(targetLink, link.target);

                    target = !link.targetExists ? missing(targetLink, link.target, 'missing') : docs.has(id) ? id : null;
                }
            }

            if (CommonUtils.notNull(target)) {
                edge(source.id, target, link.count);
            }
        }

        for (const link of input.hiddenLinks) {
            const targetKb = CommonUtils.isNull(link.targetKb) || link.state !== 'kb' ? undefined : kbOf.get(link.targetKb);
            const target = CommonUtils.isUndefined(targetKb) || !scope.has(targetKb) || !link.targetExists
                ? undefined
                : LinkGraphService.nodeId(link.targetKb!, link.target);

            if (CommonUtils.notUndefined(target) && docs.has(target)) {
                edge(hide(linkIdOf.get(link.sourceKb)!), target, link.count);
            }
        }

        return this.assemble(docs, others, urls, [...edges.values()]);
    }

    private assemble(
        docs: ReadonlyMap<string, Doc>,
        others: ReadonlyMap<string, LinkGraphNode>,
        urls: ReadonlySet<string>,
        links: LinkGraphEdge[]
    ): LinkGraph {
        const inbound = new Map<string, number>();
        const outbound = new Map<string, number>();

        for (const link of links) {
            if (!urls.has(link.target)) {
                outbound.set(link.source, (outbound.get(link.source) ?? 0) + 1);
            }

            inbound.set(link.target, (inbound.get(link.target) ?? 0) + 1);
        }

        const documents = [...docs.values()].map((doc) => ({ ...doc, in: inbound.get(doc.id) ?? 0, out: outbound.get(doc.id) ?? 0, external: doc.external ?? 0 }));
        const rest = [...others.values()].sort((a, b) => a.kind === b.kind ? a.id.localeCompare(b.id) : a.kind === 'missing' ? -1 : 1);
        const external: LinkGraphNode[] = [...urls].sort((a, b) => a.localeCompare(b)).map((url) => ({ id: url, kind: 'external', in: inbound.get(url)! }));

        return {
            nodes: [...documents, ...rest, ...external],
            links,
            orphans: documents.filter((doc) => doc.in === 0 && doc.out === 0).map((doc) => doc.id),
            hubs: documents
                .filter((doc) => doc.in > 0)
                .sort((a, b) => b.in - a.in || a.id.localeCompare(b.id))
                .slice(0, HUBS)
                .map((doc) => ({ id: doc.id, in: doc.in }))
        };
    }

    private doc(id: string, kb: string, row: DocumentGraphNodeDTO, include: LinkGraphInput['include']): Doc {
        return {
            id,
            kind: 'doc',
            kb,
            docId: row.externalId,
            title: row.title,
            type: LinkGraphService.stringField(row.metadata['type']),
            area: LinkGraphService.stringField(row.computed['area']),
            in: 0,
            out: 0,
            external: 0,
            ...(include.metadata ? { metadata: row.metadata, computed: row.computed } : {}),
            ...(include.snippet ? { snippet: this.snippet(row) } : {})
        };
    }

    /** The frontmatter `description`, else the start of the body after its title heading. */
    private snippet(row: DocumentGraphNodeDTO): string {
        const description = LinkGraphService.stringField(row.metadata['description']);

        if (CommonUtils.notNull(description)) {
            return this.shorten(description);
        }

        const lines = this.frontmatter.parse(row.content ?? '').body.split(/\r?\n/);
        const first = lines.findIndex((line) => StringUtils.isNotEmpty(line.trim()));

        return this.shorten(lines.slice(first >= 0 && HEADING.test(lines[first]) ? first + 1 : Math.max(first, 0)).join(' '));
    }

    private shorten(text: string): string {
        return text.replace(/\s+/g, ' ').trim().slice(0, SNIPPET_LENGTH);
    }

    private static stringField(value: unknown): string | null {
        // Typed loosely so the guard can narrow it; a non-string fails the guard at runtime.
        const text = value as string | null | undefined;

        return StringUtils.isNotEmpty(text) ? text : null;
    }

    private static nodeId(kb: string, docId: string): string {
        return `kb:${kb}/${docId}`;
    }
}
