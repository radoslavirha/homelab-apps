import { CommonUtils } from '@radoslavirha/utils';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FacetValueDTO } from '../storage/postgres/dto/FacetValueDTO.js';
import { DocumentRepository } from '../storage/postgres/DocumentRepository.js';
import { ConfigService } from './ConfigService.js';
import { FacetService } from './FacetService.js';

const row = (source: string, key: string, value: string, count: number): FacetValueDTO => CommonUtils.buildModelStrict(FacetValueDTO, { source, key, value, count });

describe('FacetService', () => {
    let service: FacetService;
    let documents: DocumentRepository;
    let configService: ConfigService;

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        service = PlatformTest.get<FacetService>(FacetService);
        documents = PlatformTest.get<DocumentRepository>(DocumentRepository);
        configService = PlatformTest.get<ConfigService>(ConfigService);
    });
    afterEach(PlatformTest.reset);

    it('groups the rows by source and key, listing the values of a key within the limit', async () => {
        expect.assertions(2);

        const facets = vi.spyOn(documents, 'facets').mockResolvedValue([
            row('metadata', 'type', 'spec', 3),
            row('metadata', 'type', 'gotcha', 1),
            row('computed', 'type', 'x', 2)
        ]);
        const [dev] = configService.config.knowledgeBases;

        expect(await service.facets([dev])).toEqual([
            { source: 'metadata', key: 'type', distinct: 2, values: [{ value: 'spec', documents: 3 }, { value: 'gotcha', documents: 1 }] },
            { source: 'computed', key: 'type', distinct: 1, values: [{ value: 'x', documents: 2 }] }
        ]);
        expect(facets).toHaveBeenCalledWith([dev.id]);
    });

    it('lists only the count of a key with more distinct values than the limit', async () => {
        expect.assertions(1);

        vi.spyOn(configService, 'config', 'get').mockReturnValue({ ...configService.config, facets: { maxDistinctValues: 2 } });
        vi.spyOn(documents, 'facets').mockResolvedValue([
            row('metadata', 'id', 'a', 1),
            row('metadata', 'id', 'b', 1),
            row('metadata', 'id', 'c', 1),
            row('metadata', 'type', 'spec', 3),
            row('metadata', 'type', 'gotcha', 1)
        ]);

        expect(await service.facets(configService.config.knowledgeBases)).toEqual([
            { source: 'metadata', key: 'id', distinct: 3, values: null },
            { source: 'metadata', key: 'type', distinct: 2, values: [{ value: 'spec', documents: 3 }, { value: 'gotcha', documents: 1 }] }
        ]);
    });

    it('lists nothing for no knowledge base', async () => {
        expect.assertions(1);

        vi.spyOn(documents, 'facets').mockResolvedValue([]);

        expect(await service.facets([])).toEqual([]);
    });
});
