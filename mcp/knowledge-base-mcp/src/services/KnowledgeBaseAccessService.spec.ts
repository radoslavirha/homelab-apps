import { Serializer } from '@radoslavirha/tsed-common';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConventionsResponseDTO } from '../endpoints/knowledge-base-api/dto/ConventionsResponseDTO.js';
import { KnowledgeBaseApiEndpoint } from '../endpoints/knowledge-base-api/KnowledgeBaseApiEndpoint.js';
import { KnowledgeBaseAccessService } from './KnowledgeBaseAccessService.js';
import { McpEndpointService } from './McpEndpointService.js';

const conventions = (kb: string, id: string): ConventionsResponseDTO => Serializer.deserialize({ kb, id, path: null, markdown: null, version: null }, ConventionsResponseDTO);

describe('KnowledgeBaseAccessService', () => {
    let service: KnowledgeBaseAccessService;
    let api: KnowledgeBaseApiEndpoint;
    let endpoint: McpEndpointService;

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        service = PlatformTest.get<KnowledgeBaseAccessService>(KnowledgeBaseAccessService);
        api = PlatformTest.get<KnowledgeBaseApiEndpoint>(KnowledgeBaseApiEndpoint);
        endpoint = PlatformTest.get<McpEndpointService>(McpEndpointService);
    });
    afterEach(PlatformTest.reset);
    afterEach(() => vi.restoreAllMocks());

    it('gives the link ids of the knowledge bases the caller may read, asking the API for none of the others', async () => {
        expect.assertions(2);

        vi.spyOn(endpoint, 'readableKnowledgeBases').mockReturnValue(['development']);
        const spy = vi.spyOn(api, 'conventions').mockResolvedValue(conventions('development', 'dev-kb'));

        await expect(service.readableLinkIds()).resolves.toEqual(new Set(['dev-kb']));
        expect(spy).toHaveBeenCalledTimes(1);
    });

    it('asks for a link id once', async () => {
        expect.assertions(1);

        vi.spyOn(endpoint, 'readableKnowledgeBases').mockReturnValue(['development']);
        const spy = vi.spyOn(api, 'conventions').mockResolvedValue(conventions('development', 'dev-kb'));

        await service.readableLinkIds();
        await service.readableLinkIds();

        expect(spy).toHaveBeenCalledTimes(1);
    });

    it('leaves out a knowledge base whose link id cannot be learned', async () => {
        expect.assertions(1);

        vi.spyOn(endpoint, 'readableKnowledgeBases').mockReturnValue(['development', 'loxone']);
        vi.spyOn(api, 'conventions').mockImplementation(async ({ kb }) => {
            if (kb === 'loxone') {
                throw new Error('down');
            }

            return conventions('development', 'dev-kb');
        });

        await expect(service.readableLinkIds()).resolves.toEqual(new Set(['dev-kb']));
    });
});
