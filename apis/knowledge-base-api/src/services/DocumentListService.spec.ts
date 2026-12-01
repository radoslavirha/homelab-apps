import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import { DocumentRepository } from '../storage/postgres/DocumentRepository.js';
import { chunkDTO, documentDTO, seedDocument, truncateIndex } from '../test/seed.js';
import { ConfigService } from './ConfigService.js';
import { DocumentListService } from './DocumentListService.js';

describe('DocumentListService', () => {
    let service: DocumentListService;
    let knowledgeBases: KnowledgeBaseConfig[];

    const PATHS = ['raw/a.md', 'raw/b.md', 'raw/c.md', 'work/a/spec.md', 'work/b/spec.md'];

    beforeEach(PlatformTest.create);
    beforeEach(async () => {
        service = PlatformTest.get<DocumentListService>(DocumentListService);
        ({ knowledgeBases } = PlatformTest.get<ConfigService>(ConfigService).config);
        await truncateIndex();

        for (const path of PATHS) {
            await seedDocument(documentDTO(path), [chunkDTO(0, 'A', `body of ${path}`)]);
        }
    });
    afterEach(PlatformTest.reset);
    afterEach(() => vi.restoreAllMocks());

    it('walks every document page by page with the cursor it hands out, the last page saying there is no next', async () => {
        expect.assertions(4);

        const first = await service.list({ knowledgeBases, filter: new Map(), limit: 2 });
        const second = await service.list({ knowledgeBases, filter: new Map(), limit: 2, cursor: first.nextCursor! });
        const third = await service.list({ knowledgeBases, filter: new Map(), limit: 2, cursor: second.nextCursor! });

        expect(first.documents.map((document) => document.externalId)).toEqual(['raw/a.md', 'raw/b.md']);
        expect(second.documents.map((document) => document.externalId)).toEqual(['raw/c.md', 'work/a/spec.md']);
        expect(third.documents.map((document) => document.externalId)).toEqual(['work/b/spec.md']);
        expect(third.nextCursor).toBeNull();
    });

    it('says there is no next page when the last page is exactly full', async () => {
        expect.assertions(2);

        const page = await service.list({ knowledgeBases, filter: new Map(), limit: PATHS.length });

        expect(page.documents).toHaveLength(PATHS.length);
        expect(page.nextCursor).toBeNull();
    });

    it('asks the repository for one more than the limit, with the prefix, and treats an empty prefix as none', async () => {
        expect.assertions(2);

        const list = vi.spyOn(PlatformTest.get<DocumentRepository>(DocumentRepository), 'list');

        await service.list({ knowledgeBases, filter: new Map(), limit: 2, prefix: 'work/' });
        await service.list({ knowledgeBases, filter: new Map(), limit: 2, prefix: '' });

        expect(list).toHaveBeenNthCalledWith(1, ['development'], new Map(), 'work/', null, 3);
        expect(list).toHaveBeenNthCalledWith(2, ['development'], new Map(), null, null, 3);
    });

    it.each([
        ['not base64 JSON', '!!!'],
        ['JSON of the wrong shape', Buffer.from('{"kb":"development"}').toString('base64url')],
        ['a pair that is not two strings', Buffer.from('["development",1]').toString('base64url')]
    ])('refuses a cursor that is %s with 400', async (_reason, cursor) => {
        expect.assertions(1);

        await expect(service.list({ knowledgeBases, filter: new Map(), limit: 2, cursor })).rejects.toMatchObject({ status: 400 });
    });
});
