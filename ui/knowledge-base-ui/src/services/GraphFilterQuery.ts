import type { FacetSelection } from '../model/FacetSelection.js';
import type { FacetSource } from '../model/FacetSource.js';
import type { GraphFilterValue } from '../model/GraphFilterValue.js';

/**
 * The filters as parameters of the page's address, so that a link opens the same view:
 * `kb=<id>`, `<source>.<key>=<value>` once per picked value, `hidden=off` and `external=on`.
 * Only what differs from the default is written.
 */
export class GraphFilterQuery {
    private static readonly SOURCES: readonly FacetSource[] = ['metadata', 'computed'];

    /** The filters the parameters hold; unset when they hold none. */
    public read(params: URLSearchParams): GraphFilterValue | undefined {
        const kb = params.get('kb') ?? '';
        const facets = [...new Set(params.keys())].flatMap(name => this.readFacet(params, name));
        const showHidden = params.get('hidden') !== 'off';
        const showExternal = params.get('external') === 'on';
        if (kb === '' && facets.length === 0 && showHidden && !showExternal) {
            return undefined;
        }
        return { kb: kb === '' ? undefined : kb, facets, showHidden, showExternal };
    }

    /** The parameters with these filters in place of the ones they held; other parameters stay. */
    public write(params: URLSearchParams, filter: GraphFilterValue): URLSearchParams {
        const next = new URLSearchParams([...params].filter(([name]) => !this.isFilter(name)));
        if (filter.kb !== undefined) next.set('kb', filter.kb);
        for (const { source, key, values } of filter.facets) {
            for (const value of values) next.append(`${source}.${key}`, value);
        }
        if (!filter.showHidden) next.set('hidden', 'off');
        if (filter.showExternal) next.set('external', 'on');
        return next;
    }

    private readFacet(params: URLSearchParams, name: string): FacetSelection[] {
        const source = this.sourceOf(name);
        if (source === undefined) return [];
        return [{ source, key: name.slice(source.length + 1), values: [...new Set(params.getAll(name))] }];
    }

    private isFilter(name: string): boolean {
        return ['kb', 'hidden', 'external'].includes(name) || this.sourceOf(name) !== undefined;
    }

    private sourceOf(name: string): FacetSource | undefined {
        return GraphFilterQuery.SOURCES.find(source => name.startsWith(`${source}.`) && name.length > source.length + 1);
    }
}
