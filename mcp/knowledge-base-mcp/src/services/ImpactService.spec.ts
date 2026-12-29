import { CommonUtils } from '@radoslavirha/utils';
import { BadGateway, GatewayTimeout, NotImplemented } from '@tsed/exceptions';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DocumentsImpactResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentsImpactResponseDTO.js';
import { KnowledgeBaseApiEndpoint } from '../endpoints/knowledge-base-api/KnowledgeBaseApiEndpoint.js';
import { ImpactService } from './ImpactService.js';
import { McpEndpointService } from './McpEndpointService.js';

describe('ImpactService', () => {
    let service: ImpactService;
    let api: KnowledgeBaseApiEndpoint;

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        service = PlatformTest.get<ImpactService>(ImpactService);
        api = PlatformTest.get<KnowledgeBaseApiEndpoint>(KnowledgeBaseApiEndpoint);
        vi.spyOn(PlatformTest.get<McpEndpointService>(McpEndpointService), 'knowledgeBase').mockReturnValue('development');
    });
    afterEach(PlatformTest.reset);
    afterEach(() => vi.restoreAllMocks());

    it.each([
        ['with', true, 'metadata'],
        ['without', false, undefined]
    ])('asks for the endpoint\'s knowledge base, %s metadata', async (_case, withMetadata, include) => {
        expect.assertions(2);

        const response = CommonUtils.buildModelStrict(DocumentsImpactResponseDTO, { dependents: [] });
        const impact = vi.spyOn(api, 'impact').mockResolvedValue(response);

        await expect(service.dependents(['notes/a.md', 'notes/b.md'], withMetadata)).resolves.toBe(response);
        expect(impact).toHaveBeenCalledWith(expect.objectContaining({ kb: 'development', ids: ['notes/a.md', 'notes/b.md'], include }));
    });

    it('throws a refusal of the API with the API\'s own message', async () => {
        expect.assertions(1);

        const message = 'Impact is not configured for knowledge base development: its kb.yaml has no impact block.';

        vi.spyOn(api, 'impact').mockRejectedValue(new BadGateway(
            'External API KNOWLEDGE_BASE_API responded with 501',
            Object.assign(new Error('Request failed with status code 501'), { isAxiosError: true, response: { status: 501, data: { name: 'NOT_IMPLEMENTED', message, status: 501 } } })
        ));

        await expect(service.dependents(['notes/a.md'], false)).rejects.toEqual(new NotImplemented(message));
    });

    it('throws any other failure as it is', async () => {
        expect.assertions(1);

        const timeout = new GatewayTimeout('did not respond in time');

        vi.spyOn(api, 'impact').mockRejectedValue(timeout);

        await expect(service.dependents(['notes/a.md'], false)).rejects.toBe(timeout);
    });
});
