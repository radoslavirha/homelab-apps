import { CommonUtils } from '@radoslavirha/utils';
import { BadGateway, BadRequest, GatewayTimeout } from '@tsed/exceptions';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { SearchResponseDTO } from '../endpoints/knowledge-base-api/dto/SearchResponseDTO.js';
import { SearchResultDTO } from '../endpoints/knowledge-base-api/dto/SearchResultDTO.js';
import { KnowledgeBaseApiEndpoint } from '../endpoints/knowledge-base-api/KnowledgeBaseApiEndpoint.js';
import { McpSearchConfigSchema } from '../models/config/McpSearchConfig.js';
import { McpEndpointService } from './McpEndpointService.js';
import { SearchService } from './SearchService.js';

const RESERVED = { filter: 'kind:short,state:current', limit: 2 };

describe('SearchService', () => {
    let service: SearchService;
    let search: MockInstance<KnowledgeBaseApiEndpoint['search']>;

    /** A matching section of `document`. */
    const section = (document: string, heading = 'Body'): SearchResultDTO => CommonUtils.buildModelPartial(SearchResultDTO, {
        kb: 'development',
        externalId: document,
        anchor: `${document}#${heading}`,
        heading
    }) as SearchResultDTO;
    const found = (...results: SearchResultDTO[]): SearchResponseDTO => CommonUtils.buildModelPartial(SearchResponseDTO, { results }) as SearchResponseDTO;
    /** Answers the search for the sections with `hits`, and the one for the reserved places with `candidates`. */
    const answer = (hits: SearchResponseDTO, candidates: SearchResponseDTO): void => {
        search.mockImplementation(async ({ filter }) => filter === RESERVED.filter ? candidates : hits);
    };
    const configure = (config: object): void => {
        vi.spyOn(PlatformTest.get<McpEndpointService>(McpEndpointService), 'searchConfig').mockReturnValue(McpSearchConfigSchema.parse(config));
    };

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        service = PlatformTest.get<SearchService>(SearchService);
        search = vi.spyOn(PlatformTest.get<KnowledgeBaseApiEndpoint>(KnowledgeBaseApiEndpoint), 'search').mockResolvedValue(found());
        vi.spyOn(PlatformTest.get<McpEndpointService>(McpEndpointService), 'knowledgeBase').mockReturnValue('development');
        configure({ reserved: RESERVED });
    });
    afterEach(PlatformTest.reset);
    afterEach(() => vi.restoreAllMocks());

    it('searches once, and says nothing about reserved places, when the endpoint has none', async () => {
        expect.assertions(3);

        const response = found(section('specs/a.md'));

        configure({});
        search.mockResolvedValue(response);

        await expect(service.search('q')).resolves.toEqual({ response });
        expect(search).toHaveBeenCalledTimes(1);
        expect(search).toHaveBeenCalledWith(expect.objectContaining({ q: 'q', kb: 'development', filter: undefined, limit: 8, model: undefined, fullTextWeight: 0, vectorWeight: 1 }));
    });

    it('lowers the limit to the endpoint\'s max', async () => {
        expect.assertions(1);

        configure({ defaultLimit: 5, maxLimit: 10 });
        await service.search('q', undefined, 40);

        expect(search).toHaveBeenCalledWith(expect.objectContaining({ limit: 10 }));
    });

    it('sends a second search for the reserved places: the same question, model and weights, the endpoint\'s filter, five sections per place', async () => {
        expect.assertions(3);

        const same = { q: 'q', kb: 'development', model: 'qwen3-embedding:0.6b', fullTextWeight: 0.3, vectorWeight: 0.7 };

        configure({ model: 'qwen3-embedding:0.6b', weights: { vector: 0.7, fullText: 0.3 }, reserved: RESERVED });
        await service.search('q', undefined, 3);

        expect(search).toHaveBeenCalledTimes(2);
        expect(search).toHaveBeenCalledWith(expect.objectContaining({ ...same, filter: undefined, limit: 3 }));
        expect(search).toHaveBeenCalledWith(expect.objectContaining({ ...same, filter: RESERVED.filter, limit: 10 }));
    });

    it('reserves the places for documents that are not among the hits, each once with its best section, best first, up to the limit', async () => {
        expect.assertions(1);

        const response = found(section('specs/a.md'), section('notes/hit.md'));

        answer(response, found(
            section('notes/hit.md', 'Other'),
            section('notes/b.md', 'Best'),
            section('notes/b.md', 'Second'),
            section('notes/c.md'),
            section('notes/d.md')
        ));

        await expect(service.search('q')).resolves.toEqual({ response, reserved: [section('notes/b.md', 'Best'), section('notes/c.md')] });
    });

    it('returns an empty list when it looked and found nothing that is not among the hits', async () => {
        expect.assertions(1);

        const response = found(section('notes/hit.md'));

        answer(response, found(section('notes/hit.md', 'Other')));

        await expect(service.search('q')).resolves.toEqual({ response, reserved: [] });
    });

    it('searches once when the caller filters: it said what it wants to see', async () => {
        expect.assertions(3);

        const response = found(section('specs/a.md'));

        search.mockResolvedValue(response);

        await expect(service.search('q', 'area:specs')).resolves.toEqual({ response });
        expect(search).toHaveBeenCalledTimes(1);
        expect(search).toHaveBeenCalledWith(expect.objectContaining({ filter: 'area:specs' }));
    });

    it.each(['', '  '])('takes an empty filter (%j) for none', async (filter) => {
        expect.assertions(2);

        await expect(service.search('q', filter)).resolves.toEqual(expect.objectContaining({ reserved: [] }));
        expect(search).toHaveBeenCalledTimes(2);
    });

    it('fails as a whole when the search for the reserved places fails: an answer without them would read as "there are none"', async () => {
        expect.assertions(1);

        const timeout = new GatewayTimeout('did not respond in time');

        search.mockImplementation(async ({ filter }) => {
            if (filter === RESERVED.filter) {
                throw timeout;
            }

            return found(section('specs/a.md'));
        });

        await expect(service.search('q')).rejects.toBe(timeout);
    });

    it('reports a 400 of the API as the caller\'s mistake', async () => {
        expect.assertions(2);

        search.mockRejectedValue(new BadGateway(
            'External API KNOWLEDGE_BASE_API responded with 400',
            Object.assign(new Error('Request failed with status code 400'), { isAxiosError: true, response: { status: 400 } })
        ));

        const failure = service.search('q', 'area');

        await expect(failure).rejects.toBeInstanceOf(BadRequest);
        await expect(failure).rejects.toThrow('check `filter`');
    });
});
