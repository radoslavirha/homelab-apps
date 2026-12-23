import { Serializer } from '@radoslavirha/tsed-common';
import { type BaseLogger, Logger } from '@radoslavirha/tsed-logger';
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

    let warn: ReturnType<typeof vi.fn>;

    beforeEach(PlatformTest.create);
    beforeEach(async () => {
        warn = vi.fn();
        service = await PlatformTest.invoke<KnowledgeBaseAccessService>(KnowledgeBaseAccessService, [
            { token: Logger, use: { child: () => ({ warn }) as unknown as BaseLogger } }
        ]);
        api = PlatformTest.get<KnowledgeBaseApiEndpoint>(KnowledgeBaseApiEndpoint);
        endpoint = PlatformTest.get<McpEndpointService>(McpEndpointService);
    });
    afterEach(PlatformTest.reset);
    afterEach(() => vi.restoreAllMocks());
    afterEach(() => vi.useRealTimers());

    it('gives the link ids of the knowledge bases the caller may read, asking the API for none of the others', async () => {
        expect.assertions(2);

        vi.spyOn(endpoint, 'readableKnowledgeBases').mockReturnValue(['development']);
        const spy = vi.spyOn(api, 'conventions').mockResolvedValue(conventions('development', 'dev-kb'));

        await expect(service.readableLinkIds()).resolves.toEqual(new Set(['dev-kb']));
        expect(spy).toHaveBeenCalledTimes(1);
    });

    it('reuses a link id for five minutes, then takes a changed one', async () => {
        expect.assertions(4);

        vi.useFakeTimers({ toFake: ['Date'], now: 0 });

        vi.spyOn(endpoint, 'readableKnowledgeBases').mockReturnValue(['development']);
        const spy = vi.spyOn(api, 'conventions')
            .mockResolvedValueOnce(conventions('development', 'dev-kb'))
            .mockResolvedValueOnce(conventions('development', 'renamed-kb'));

        await expect(service.readableLinkIds()).resolves.toEqual(new Set(['dev-kb']));
        vi.setSystemTime(5 * 60 * 1000 - 1);
        await expect(service.readableLinkIds()).resolves.toEqual(new Set(['dev-kb']));
        vi.setSystemTime(5 * 60 * 1000);
        await expect(service.readableLinkIds()).resolves.toEqual(new Set(['renamed-kb']));

        expect(spy).toHaveBeenCalledTimes(2);
    });

    it('leaves out a knowledge base whose link id cannot be learned, and logs it', async () => {
        expect.assertions(2);

        vi.spyOn(endpoint, 'readableKnowledgeBases').mockReturnValue(['development', 'loxone']);
        vi.spyOn(api, 'conventions').mockImplementation(async ({ kb }) => {
            if (kb === 'loxone') {
                throw new Error('down');
            }

            return conventions('development', 'dev-kb');
        });

        await expect(service.readableLinkIds()).resolves.toEqual(new Set(['dev-kb']));
        expect(warn).toHaveBeenCalledWith(expect.any(String), { event: 'KB_LINK_ID_UNREADABLE', knowledgeBase: 'loxone', error: 'down' });
    });
});
