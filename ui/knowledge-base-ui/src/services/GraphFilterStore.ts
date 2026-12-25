import type { GraphFilterValue } from '../model/GraphFilterValue.js';
import { GraphFilterQuery } from './GraphFilterQuery.js';

/**
 * The filters used last, per browser, written as they are in the address. Storage may be missing or
 * refuse access (private mode, a blocked origin): reads then find nothing and writes are dropped.
 */
export class GraphFilterStore {
    private static readonly KEY = 'knowledge-base-ui.graph-filter';

    private readonly query = new GraphFilterQuery();

    public constructor(private readonly storage: () => Storage = () => window.localStorage) {}

    /** The saved filters; unset when none are. */
    public get(): GraphFilterValue | undefined {
        try {
            return this.query.read(new URLSearchParams(this.storage().getItem(GraphFilterStore.KEY) ?? ''));
        } catch {
            return undefined;
        }
    }

    /** Saves the filters; the default ones remove what was saved. */
    public set(filter: GraphFilterValue): void {
        const saved = this.query.write(new URLSearchParams(), filter).toString();
        try {
            if (saved === '') {
                this.storage().removeItem(GraphFilterStore.KEY);
            } else {
                this.storage().setItem(GraphFilterStore.KEY, saved);
            }
        } catch {
            // Storage refused: the filters are not kept.
        }
    }
}
