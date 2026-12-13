import type { GraphFilterOptions } from '../model/GraphFilterOptions.js';
import type { GraphFilterValue } from '../model/GraphFilterValue.js';
import type { GraphModel } from '../model/GraphModel.js';
import type { GraphNode } from '../model/GraphNode.js';
import type { GraphView } from '../model/GraphView.js';

/**
 * Picks what is drawn. The filters pick documents; while one is set, a missing or hidden node is
 * drawn only when a drawn document links to it or from it. Hidden nodes are drawn only when shown.
 * External nodes are drawn only when shown and a drawn document links to them.
 */
export class GraphFilter {
    public apply(model: GraphModel, filter: GraphFilterValue): GraphView {
        const docs = new Set(model.nodes.filter(node => this.matches(node, filter)).map(node => node.id));
        const linked = new Set<string>();
        for (const edge of model.edges) {
            if (docs.has(edge.source)) linked.add(edge.target);
            if (docs.has(edge.target)) linked.add(edge.source);
        }

        const filtering = filter.kb !== undefined || filter.area !== undefined || filter.type !== undefined;
        const nodes = model.nodes.filter(node => {
            if (node.kind === 'doc') return docs.has(node.id);
            if (node.kind === 'external') return filter.showExternal && linked.has(node.id);
            return (!filtering || linked.has(node.id)) && (node.kind !== 'hidden' || filter.showHidden);
        });
        const shown = new Set(nodes.map(node => node.id));
        const edges = model.edges.filter(edge => shown.has(edge.source) && shown.has(edge.target));
        return { kbs: this.knowledgeBases(model), nodes, edges };
    }

    public options(model: GraphModel): GraphFilterOptions {
        const docs = model.nodes.filter(node => node.kind === 'doc');
        return {
            kbs: this.knowledgeBases(model),
            areas: this.distinct(docs.map(node => node.area)),
            types: this.distinct(docs.map(node => node.type))
        };
    }

    /** The value of a filter field picked in a select, whose empty option does not filter. */
    public fieldValue(selected: string): string | undefined {
        return selected === '' ? undefined : selected;
    }

    private knowledgeBases(model: GraphModel): string[] {
        return this.distinct(model.knowledgeBases.map(kb => kb.linkId));
    }

    private matches(node: GraphNode, filter: GraphFilterValue): boolean {
        return node.kind === 'doc'
            && (filter.kb === undefined || node.kb === filter.kb)
            && (filter.area === undefined || node.area === filter.area)
            && (filter.type === undefined || node.type === filter.type);
    }

    private distinct(values: readonly (string | undefined)[]): string[] {
        return [...new Set(values.filter((value): value is string => value !== undefined))].sort();
    }
}
