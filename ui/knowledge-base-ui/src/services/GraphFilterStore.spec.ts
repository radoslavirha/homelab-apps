import { afterEach, describe, expect, it } from 'vitest';
import { GraphFilter } from './GraphFilter.js';
import { GraphFilterStore } from './GraphFilterStore.js';

const KEY = 'knowledge-base-ui.graph-filter';

const filter = { ...GraphFilter.NONE, kb: 'development', facets: [{ source: 'metadata' as const, key: 'type', values: ['spec'] }] };

const refusing = (): Storage => {
    throw new Error('SecurityError');
};

afterEach(() => {
    window.localStorage.clear();
});

describe('GraphFilterStore', () => {
    it('keeps the filters in localStorage as they are in the address', () => {
        new GraphFilterStore().set(filter);

        expect(window.localStorage.getItem(KEY)).toBe('kb=development&metadata.type=spec');
        expect(new GraphFilterStore().get()).toEqual(filter);
    });

    it('removes the saved filters when the default ones are set', () => {
        const store = new GraphFilterStore();
        store.set(filter);
        store.set(GraphFilter.NONE);

        expect(window.localStorage.getItem(KEY)).toBeNull();
        expect(store.get()).toBeUndefined();
    });

    it('finds nothing in malformed storage', () => {
        window.localStorage.setItem(KEY, '{"kb":"development"}');
        expect(new GraphFilterStore().get()).toBeUndefined();
    });

    it('finds nothing and drops writes when storage refuses access', () => {
        const store = new GraphFilterStore(refusing);
        expect(() => store.set(filter)).not.toThrow();
        expect(store.get()).toBeUndefined();
    });
});
