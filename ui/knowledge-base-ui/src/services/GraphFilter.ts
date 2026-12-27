import type { Facet } from '../model/Facet.js';
import type { FacetSelection } from '../model/FacetSelection.js';
import type { FacetSource } from '../model/FacetSource.js';
import type { GraphFilterOptions } from '../model/GraphFilterOptions.js';
import type { GraphFilterValue } from '../model/GraphFilterValue.js';
import type { GraphModel } from '../model/GraphModel.js';
import type { GraphNode } from '../model/GraphNode.js';
import type { GraphView } from '../model/GraphView.js';

/**
 * Picks what is drawn. The facet filters are the API's: it returns the matching documents, and
 * `filterParams` turns the selection into its `filter` parameters. Here only the knowledge base
 * and the show switches pick. The filters pick documents; while one is set, a missing or hidden node is
 * drawn only when a drawn document links to it or from it. Hidden nodes are drawn only when shown.
 * External nodes are drawn only when shown and a drawn document links to them.
 */
export class GraphFilter {
    /** The filters of a page nobody has filtered. */
    public static readonly NONE: GraphFilterValue = { facets: [], showHidden: true, showExternal: false };

    public apply(model: GraphModel, filter: GraphFilterValue): GraphView {
        const docs = new Set(model.nodes.filter(node => this.matches(node, filter)).map(node => node.id));
        const linked = new Set<string>();
        for (const edge of model.edges) {
            if (docs.has(edge.source)) linked.add(edge.target);
            if (docs.has(edge.target)) linked.add(edge.source);
        }

        const filtering = filter.kb !== undefined || filter.facets.length > 0;
        const nodes = model.nodes.filter(node => {
            if (node.kind === 'doc') return docs.has(node.id);
            if (node.kind === 'external') return filter.showExternal && linked.has(node.id);
            return (!filtering || linked.has(node.id)) && (node.kind !== 'hidden' || filter.showHidden);
        });
        const shown = new Set(nodes.map(node => node.id));
        const edges = model.edges.filter(edge => shown.has(edge.source) && shown.has(edge.target));
        return { kbs: this.knowledgeBases(model), nodes, edges };
    }

    /** What the filters offer: the knowledge bases of the model and the facets that list their values. */
    public options(model: GraphModel, facets: readonly Facet[]): GraphFilterOptions {
        return {
            kbs: this.knowledgeBases(model),
            facets: facets.filter(facet => facet.values !== undefined && facet.values.length > 0)
        };
    }

    /**
     * The filters without what is not offered (any more). They come from a link or from the last visit:
     * a value since gone would leave the graph empty, with nothing on the page to say why.
     */
    public offered(filter: GraphFilterValue, options: GraphFilterOptions): GraphFilterValue {
        return {
            ...filter,
            kb: filter.kb !== undefined && options.kbs.includes(filter.kb) ? filter.kb : undefined,
            facets: this.offeredFacets(filter.facets, options.facets)
        };
    }

    /** The picked values their facet lists; a key left with none is dropped. */
    public offeredFacets(selections: readonly FacetSelection[], facets: readonly Facet[]): FacetSelection[] {
        return selections.flatMap(({ source, key, values }) => {
            const listed = facets.find(facet => facet.source === source && facet.key === key)?.values ?? [];
            const kept = values.filter(value => listed.includes(value));
            return kept.length === 0 ? [] : [{ source, key, values: kept }];
        });
    }

    /** The graph's `filter` parameters for a selection: `<source>.<key>:<value>`, one per value. */
    public filterParams(facets: readonly FacetSelection[]): string[] {
        return facets.flatMap(({ source, key, values }) => values.map(value => `${source}.${key}:${value}`));
    }

    /** The selection after one facet key's picked values change; no value drops the key. */
    public select(facets: readonly FacetSelection[], source: FacetSource, key: string, values: readonly string[]): FacetSelection[] {
        const others = facets.filter(facet => facet.source !== source || facet.key !== key);
        return values.length === 0 ? others : [...others, { source, key, values }];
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
            && (filter.kb === undefined || node.kb === filter.kb);
    }

    private distinct(values: readonly string[]): string[] {
        return [...new Set(values)].sort();
    }
}
