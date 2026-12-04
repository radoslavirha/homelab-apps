import { CommonUtils } from '@radoslavirha/utils';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DocumentListItem } from '../models/DocumentListItem.js';
import { DocumentsGetResponse } from '../models/DocumentsGetResponse.js';
import { DocumentsListGetResponse } from '../models/DocumentsListGetResponse.js';
import { DocumentListItemDTO } from '../storage/postgres/dto/DocumentListItemDTO.js';
import { DocumentDTO } from '../storage/postgres/dto/DocumentDTO.js';
import { TestFakes } from '../test/TestFakes.js';
import { TestSeed } from '../test/TestSeed.js';
import { DocumentMapper } from './DocumentMapper.js';

describe('DocumentMapper', () => {
    let mapper: DocumentMapper;

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        mapper = PlatformTest.get<DocumentMapper>(DocumentMapper);
    });
    afterEach(PlatformTest.reset);

    it('maps a source document to a storage DTO of its knowledge base, metadata and computed fields copied rather than shared', () => {
        const source = TestFakes.sourceDocument('raw/a.md', '# A', { date: '2026-01-01', metadata: { area: 'x', repos: ['x'] }, computed: { area: 'raw' } });
        const dto = mapper.sourceToStorage('development', source);

        expect(dto).toBeInstanceOf(DocumentDTO);
        expect(dto).toEqual(expect.objectContaining({
            kb: 'development',
            externalId: 'raw/a.md',
            title: 'raw/a.md',
            date: '2026-01-01',
            url: 'https://example.test/blob/c1/raw/a.md',
            content: '# A',
            version: 'c1',
            metadata: { area: 'x', repos: ['x'] },
            computed: { area: 'raw' }
        }));
        expect(dto.metadata).not.toBe(source.metadata);
        expect(dto.computed).not.toBe(source.computed);
    });

    it('maps a stored document to the GET /documents response', () => {
        const response = mapper.storageToResponse(TestSeed.documentDTO('raw/a.md', { date: '2026-01-01' }));

        expect(response).toBeInstanceOf(DocumentsGetResponse);
        expect(response).toEqual(expect.objectContaining({ kb: 'development', externalId: 'raw/a.md', date: '2026-01-01', version: 'c1', metadata: {}, computed: { area: 'raw' } }));
    });

    it('maps listing rows to the GET /documents/list response, the id under `path`, the cursor kept', () => {
        const row = CommonUtils.buildModelStrict(DocumentListItemDTO, {
            kb: 'development', externalId: 'work/a/spec.md', title: 'A', url: null, version: 'b1', metadata: { status: 'draft' }, computed: { area: 'work' }
        });
        const response = mapper.storageToListResponse([row], 'next');

        expect(response).toBeInstanceOf(DocumentsListGetResponse);
        expect(response.documents[0]).toBeInstanceOf(DocumentListItem);
        expect(response).toEqual({
            documents: [{ kb: 'development', path: 'work/a/spec.md', title: 'A', url: null, version: 'b1', metadata: { status: 'draft' }, computed: { area: 'work' } }],
            nextCursor: 'next'
        });
    });
});
