import type { GraphNode } from '../model/GraphNode.js';

/**
 * Finds documents among graph nodes by title and path: every word of the query has to be in one of
 * the two, whatever the case. A match in the title ranks before one that needs the path.
 */
export class DocumentSearch {
    public find(nodes: readonly GraphNode[], query: string): GraphNode[] {
        const words = query.toLowerCase().split(/\s+/).filter(word => word !== '');
        if (words.length === 0) return [];
        return nodes
            .filter(node => node.kind === 'doc')
            .map(node => ({ node, title: (node.title ?? '').toLowerCase(), path: (node.docId ?? '').toLowerCase() }))
            .filter(({ title, path }) => words.every(word => title.includes(word) || path.includes(word)))
            .map(({ node, title }) => ({ node, rank: words.every(word => title.includes(word)) ? 0 : 1 }))
            .sort((a, b) => a.rank - b.rank || this.label(a.node).localeCompare(this.label(b.node)))
            .map(({ node }) => node);
    }

    /** What a document is called: its title, else its path. */
    public label(node: GraphNode): string {
        return node.title ?? node.docId ?? node.id;
    }
}
