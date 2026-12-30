import { CommonUtils } from '@radoslavirha/utils';
import { BadGateway, GatewayTimeout, NotFound } from '@tsed/exceptions';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DocumentLinksResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentLinksResponseDTO.js';
import { DocumentsGraphResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentsGraphResponseDTO.js';
import { KnowledgeBaseApiEndpoint } from '../endpoints/knowledge-base-api/KnowledgeBaseApiEndpoint.js';
import { McpEndpointService } from './McpEndpointService.js';
import { LinkService } from './LinkService.js';

/** A call the API answered with `status`, as http-provider reports it. */
const failure = (status: number): BadGateway => new BadGateway(
    `External API KNOWLEDGE_BASE_API responded with ${status}`,
    Object.assign(new Error(`Request failed with status code ${status}`), { isAxiosError: true, response: { status, data: {} } })
);

describe('LinkService', () => {
    let service: LinkService;
    let api: KnowledgeBaseApiEndpoint;

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        service = PlatformTest.get<LinkService>(LinkService);
        api = PlatformTest.get<KnowledgeBaseApiEndpoint>(KnowledgeBaseApiEndpoint);

        const endpoint = PlatformTest.get<McpEndpointService>(McpEndpointService);

        vi.spyOn(endpoint, 'knowledgeBase').mockReturnValue('development');
    });
    afterEach(PlatformTest.reset);
    afterEach(() => vi.restoreAllMocks());

    it.each([
        ['with', true, 'metadata,computed'],
        ['without', false, undefined]
    ])('asks for the links of a document, %s metadata', async (_case, withMetadata, include) => {
        expect.assertions(2);

        const response = CommonUtils.buildModelPartial(DocumentLinksResponseDTO, {}) as DocumentLinksResponseDTO;
        const links = vi.spyOn(api, 'links').mockResolvedValue(response);

        await expect(service.links('notes/a.md', withMetadata)).resolves.toBe(response);
        expect(links).toHaveBeenCalledWith(expect.objectContaining({ id: 'notes/a.md', kb: 'development', include }));
    });

    it('asks for the graph of the endpoint\'s knowledge base', async () => {
        expect.assertions(2);

        const response = CommonUtils.buildModelPartial(DocumentsGraphResponseDTO, {}) as DocumentsGraphResponseDTO;
        const graph = vi.spyOn(api, 'graph').mockResolvedValue(response);

        await expect(service.graph()).resolves.toBe(response);
        expect(graph).toHaveBeenCalledWith(expect.objectContaining({ kb: 'development' }));
    });

    it('says where ids come from when the document is not there', async () => {
        expect.assertions(1);

        vi.spyOn(api, 'links').mockRejectedValue(failure(404));

        await expect(service.links('notes/a.md', false)).rejects.toEqual(new NotFound('No document "notes/a.md" in this knowledge base. Take the id from a search hit.'));
    });

    it('says that the knowledge base is not indexed when there is no graph', async () => {
        expect.assertions(1);

        vi.spyOn(api, 'graph').mockRejectedValue(failure(404));

        await expect(service.graph()).rejects.toEqual(new NotFound('This knowledge base has no link graph to read: it is not indexed yet.'));
    });

    it('throws any other failure as it is', async () => {
        expect.assertions(2);

        const timeout = new GatewayTimeout('did not respond in time');

        vi.spyOn(api, 'links').mockRejectedValue(timeout);
        vi.spyOn(api, 'graph').mockRejectedValue(timeout);

        await expect(service.links('notes/a.md', false)).rejects.toBe(timeout);
        await expect(service.graph()).rejects.toBe(timeout);
    });
});
