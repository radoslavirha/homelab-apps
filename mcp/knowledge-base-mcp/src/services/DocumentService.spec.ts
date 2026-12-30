import { CommonUtils } from '@radoslavirha/utils';
import { BadGateway, BadRequest, GatewayTimeout, NotFound } from '@tsed/exceptions';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DocumentDeleteResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentDeleteResponseDTO.js';
import { DocumentListResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentListResponseDTO.js';
import { DocumentResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentResponseDTO.js';
import { DocumentWriteResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentWriteResponseDTO.js';
import { KnowledgeBaseApiEndpoint } from '../endpoints/knowledge-base-api/KnowledgeBaseApiEndpoint.js';
import { DeleteInput } from '../models/DeleteInput.js';
import { ListInput } from '../models/ListInput.js';
import { WriteInput } from '../models/WriteInput.js';
import { McpEndpointService } from './McpEndpointService.js';
import { DocumentService } from './DocumentService.js';

/** A call the API answered with `status`, as http-provider reports it. */
const failure = (status: number): BadGateway => new BadGateway(
    `External API KNOWLEDGE_BASE_API responded with ${status}`,
    Object.assign(new Error(`Request failed with status code ${status}`), { isAxiosError: true, response: { status, data: {} } })
);

describe('DocumentService', () => {
    let service: DocumentService;
    let api: KnowledgeBaseApiEndpoint;

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        service = PlatformTest.get<DocumentService>(DocumentService);
        api = PlatformTest.get<KnowledgeBaseApiEndpoint>(KnowledgeBaseApiEndpoint);

        const endpoint = PlatformTest.get<McpEndpointService>(McpEndpointService);

        vi.spyOn(endpoint, 'knowledgeBase').mockReturnValue('development');
        vi.spyOn(endpoint, 'username').mockReturnValue('jdoe');
    });
    afterEach(PlatformTest.reset);
    afterEach(() => vi.restoreAllMocks());

    it('reads a document of the endpoint\'s knowledge base', async () => {
        expect.assertions(2);

        const response = CommonUtils.buildModelPartial(DocumentResponseDTO, {}) as DocumentResponseDTO;
        const read = vi.spyOn(api, 'document').mockResolvedValue(response);

        await expect(service.read('notes/a.md')).resolves.toBe(response);
        expect(read).toHaveBeenCalledWith(expect.objectContaining({ id: 'notes/a.md', kb: 'development' }));
    });

    it('lists the endpoint\'s knowledge base with what the caller asked for', async () => {
        expect.assertions(2);

        const response = CommonUtils.buildModelPartial(DocumentListResponseDTO, {}) as DocumentListResponseDTO;
        const list = vi.spyOn(api, 'list').mockResolvedValue(response);
        const input = CommonUtils.buildModelPartial(ListInput, { filter: 'type:spec', prefix: 'notes/', cursor: 'next', limit: 5 }) as ListInput;

        await expect(service.list(input)).resolves.toBe(response);
        expect(list).toHaveBeenCalledWith(expect.objectContaining({ kb: 'development', filter: 'type:spec', prefix: 'notes/', cursor: 'next', limit: 5 }));
    });

    it('writes a document for the caller', async () => {
        expect.assertions(2);

        const response = CommonUtils.buildModelPartial(DocumentWriteResponseDTO, {}) as DocumentWriteResponseDTO;
        const write = vi.spyOn(api, 'writeDocument').mockResolvedValue(response);
        const input = CommonUtils.buildModelPartial(WriteInput, { id: 'notes/a.md', content: '# A', version: 'b1' }) as WriteInput;

        await expect(service.write(input)).resolves.toBe(response);
        expect(write).toHaveBeenCalledWith(expect.objectContaining({ kb: 'development', id: 'notes/a.md', content: '# A', version: 'b1' }), 'jdoe');
    });

    it('deletes a document for the caller', async () => {
        expect.assertions(2);

        const response = CommonUtils.buildModelPartial(DocumentDeleteResponseDTO, {}) as DocumentDeleteResponseDTO;
        const remove = vi.spyOn(api, 'deleteDocument').mockResolvedValue(response);
        const input = CommonUtils.buildModelPartial(DeleteInput, { id: 'notes/a.md', version: 'b1' }) as DeleteInput;

        await expect(service.delete(input)).resolves.toBe(response);
        expect(remove).toHaveBeenCalledWith(expect.objectContaining({ kb: 'development', id: 'notes/a.md', version: 'b1' }), 'jdoe');
    });

    it('says where ids come from when the document is not there', async () => {
        expect.assertions(1);

        vi.spyOn(api, 'document').mockRejectedValue(failure(404));

        await expect(service.read('notes/a.md')).rejects.toEqual(new NotFound('No document "notes/a.md" in this knowledge base. Take the id from a search hit.'));
    });

    it('says what to check when the listing is rejected', async () => {
        expect.assertions(2);

        vi.spyOn(api, 'list').mockRejectedValue(failure(400));

        const listing = service.list(CommonUtils.buildModelPartial(ListInput, {}) as ListInput);

        await expect(listing).rejects.toBeInstanceOf(BadRequest);
        await expect(listing).rejects.toHaveProperty('message', expect.stringContaining('The listing was rejected'));
    });

    it('throws any other failure as it is, also for a write and a delete', async () => {
        expect.assertions(4);

        const timeout = new GatewayTimeout('did not respond in time');

        vi.spyOn(api, 'document').mockRejectedValue(timeout);
        vi.spyOn(api, 'list').mockRejectedValue(timeout);
        vi.spyOn(api, 'writeDocument').mockRejectedValue(timeout);
        vi.spyOn(api, 'deleteDocument').mockRejectedValue(timeout);

        await expect(service.read('notes/a.md')).rejects.toBe(timeout);
        await expect(service.list(CommonUtils.buildModelPartial(ListInput, {}) as ListInput)).rejects.toBe(timeout);
        await expect(service.write(CommonUtils.buildModelPartial(WriteInput, {}) as WriteInput)).rejects.toBe(timeout);
        await expect(service.delete(CommonUtils.buildModelPartial(DeleteInput, {}) as DeleteInput)).rejects.toBe(timeout);
    });
});
