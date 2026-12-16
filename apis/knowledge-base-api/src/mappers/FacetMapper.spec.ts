import { CommonUtils } from '@radoslavirha/utils';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Facet } from '../models/Facet.js';
import { FacetValue } from '../models/FacetValue.js';
import { FacetValueDTO } from '../storage/postgres/dto/FacetValueDTO.js';
import { FacetMapper } from './FacetMapper.js';

const row = (value: string, count: number): FacetValueDTO => CommonUtils.buildModelStrict(FacetValueDTO, { source: 'metadata', key: 'type', value, count });

describe('FacetMapper', () => {
    let mapper: FacetMapper;

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        mapper = PlatformTest.get<FacetMapper>(FacetMapper);
    });
    afterEach(PlatformTest.reset);

    it('maps the rows of a key to a facet, a row\'s count becoming the documents of its value', () => {
        const facet = mapper.toModel('metadata', 'type', 2, [row('spec', 3), row('gotcha', 1)]);

        expect(facet).toBeInstanceOf(Facet);
        expect(facet.values?.[0]).toBeInstanceOf(FacetValue);
        expect(facet).toEqual({ source: 'metadata', key: 'type', distinct: 2, values: [{ value: 'spec', documents: 3 }, { value: 'gotcha', documents: 1 }] });
    });

    it('keeps no values for a key with too many', () => {
        expect(mapper.toModel('computed', 'path', 900, null)).toEqual({ source: 'computed', key: 'path', distinct: 900, values: null });
    });

    it('maps a facet back to its rows, none without values', () => {
        const rows = mapper.toDTOs(mapper.toModel('metadata', 'type', 2, [row('spec', 3), row('gotcha', 1)]));

        expect(rows[0]).toBeInstanceOf(FacetValueDTO);
        expect(rows).toEqual([row('spec', 3), row('gotcha', 1)]);
        expect(mapper.toDTOs(mapper.toModel('metadata', 'title', 900, null))).toEqual([]);
    });
});
