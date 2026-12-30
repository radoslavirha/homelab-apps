import { CommonUtils } from '@radoslavirha/utils';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ConventionsResponseDTO } from '../endpoints/knowledge-base-api/dto/ConventionsResponseDTO.js';
import { KnowledgeBaseApiEndpoint } from '../endpoints/knowledge-base-api/KnowledgeBaseApiEndpoint.js';
import { ConventionsService } from './ConventionsService.js';
import { McpEndpointService } from './McpEndpointService.js';

describe('ConventionsService', () => {
    let service: ConventionsService;
    let api: KnowledgeBaseApiEndpoint;

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        service = PlatformTest.get<ConventionsService>(ConventionsService);
        api = PlatformTest.get<KnowledgeBaseApiEndpoint>(KnowledgeBaseApiEndpoint);

        const endpoint = PlatformTest.get<McpEndpointService>(McpEndpointService);

        vi.spyOn(endpoint, 'knowledgeBase').mockReturnValue('development');
    });
    afterEach(PlatformTest.reset);
    afterEach(() => vi.restoreAllMocks());

    it('asks for the endpoint\'s knowledge base', async () => {
        expect.assertions(2);

        const response = CommonUtils.buildModelPartial(ConventionsResponseDTO, {}) as ConventionsResponseDTO;
        const conventions = vi.spyOn(api, 'conventions').mockResolvedValue(response);

        await expect(service.conventions()).resolves.toBe(response);
        expect(conventions).toHaveBeenCalledWith(expect.objectContaining({ kb: 'development' }));
    });
});
