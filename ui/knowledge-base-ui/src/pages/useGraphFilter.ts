import { useCallback, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { GraphFilterValue } from '../model/GraphFilterValue.js';
import { GraphFilter } from '../services/GraphFilter.js';
import { GraphFilterQuery } from '../services/GraphFilterQuery.js';
import { GraphFilterStore } from '../services/GraphFilterStore.js';

const query = new GraphFilterQuery();
const store = new GraphFilterStore();

/**
 * The filters of the page's address, so that it can be shared as it is. An address without any gets
 * the ones this browser used last. Opening a link saves nothing: only a change here does.
 */
export const useGraphFilter = (): [GraphFilterValue, (next: GraphFilterValue) => void] => {
    const [params, setParams] = useSearchParams();
    const linked = useMemo(() => query.read(params), [params]);
    const saved = useMemo(() => linked === undefined ? store.get() : undefined, [linked]);

    useEffect(() => {
        if (saved !== undefined) setParams(previous => query.write(previous, saved), { replace: true });
    }, [saved, setParams]);

    const change = useCallback((next: GraphFilterValue) => {
        // First: the address may end up with no filters, which reads the saved ones.
        store.set(next);
        setParams(previous => query.write(previous, next), { replace: true });
    }, [setParams]);

    return [linked ?? saved ?? GraphFilter.NONE, change];
};
