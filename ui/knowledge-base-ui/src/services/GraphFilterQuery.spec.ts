import { describe, expect, it } from 'vitest';
import type { GraphFilterValue } from '../model/GraphFilterValue.js';
import { GraphFilter } from './GraphFilter.js';
import { GraphFilterQuery } from './GraphFilterQuery.js';

const query = new GraphFilterQuery();

const everything: GraphFilterValue = {
    kb: 'development',
    facets: [
        { source: 'metadata', key: 'type', values: ['spec', 'a&b\nc'] },
        { source: 'computed', key: 'type', values: ['specs'] }
    ],
    showHidden: false,
    showExternal: true
};

describe('GraphFilterQuery', () => {
    it('writes one parameter per picked value and reads the same filters back', () => {
        const params = query.write(new URLSearchParams(), everything);

        expect([...params]).toEqual([
            ['kb', 'development'],
            ['metadata.type', 'spec'],
            ['metadata.type', 'a&b\nc'],
            ['computed.type', 'specs'],
            ['hidden', 'off'],
            ['external', 'on']
        ]);
        expect(query.read(new URLSearchParams(params.toString()))).toEqual(everything);
    });

    it('writes nothing for the default filters', () => {
        expect(query.write(new URLSearchParams(), GraphFilter.NONE).toString()).toBe('');
    });

    it('replaces the filters and keeps the other parameters', () => {
        const params = new URLSearchParams('kb=homelab&metadata.status=draft&hidden=off&other=1');
        expect(query.write(params, { ...GraphFilter.NONE, kb: 'development' }).toString()).toBe('other=1&kb=development');
    });

    it('reads a repeated value once', () => {
        expect(query.read(new URLSearchParams('metadata.type=spec&metadata.type=spec'))?.facets)
            .toEqual([{ source: 'metadata', key: 'type', values: ['spec'] }]);
    });

    it('finds no filters where there are none', () => {
        expect(query.read(new URLSearchParams(''))).toBeUndefined();
        expect(query.read(new URLSearchParams('other=1&kb=&metadata.=x&type=spec&hidden=on'))).toBeUndefined();
    });
});
