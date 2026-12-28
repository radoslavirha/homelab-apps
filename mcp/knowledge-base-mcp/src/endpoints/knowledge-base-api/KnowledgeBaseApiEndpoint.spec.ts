import { HttpProviderService } from '@radoslavirha/tsed-http-provider';
import { CommonUtils } from '@radoslavirha/utils';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ExternalApi } from '../../models/config/ExternalApi.enum.js';
// registers the HttpProviderService override bound to this server's config
import '../../providers/HttpProviderProvider.js';
import { ConventionsQueryDTO } from './dto/ConventionsQueryDTO.js';
import { ConventionsResponseDTO } from './dto/ConventionsResponseDTO.js';
import { DocumentDeleteRequestDTO } from './dto/DocumentDeleteRequestDTO.js';
import { DocumentDeleteResponseDTO } from './dto/DocumentDeleteResponseDTO.js';
import { DocumentsGraphQueryDTO } from './dto/DocumentsGraphQueryDTO.js';
import { DocumentsGraphResponseDTO } from './dto/DocumentsGraphResponseDTO.js';
import { DocumentsImpactQueryDTO } from './dto/DocumentsImpactQueryDTO.js';
import { DocumentsImpactResponseDTO } from './dto/DocumentsImpactResponseDTO.js';
import { DocumentLinksQueryDTO } from './dto/DocumentLinksQueryDTO.js';
import { DocumentLinksResponseDTO } from './dto/DocumentLinksResponseDTO.js';
import { DocumentListQueryDTO } from './dto/DocumentListQueryDTO.js';
import { DocumentListResponseDTO } from './dto/DocumentListResponseDTO.js';
import { DocumentQueryDTO } from './dto/DocumentQueryDTO.js';
import { DocumentResponseDTO } from './dto/DocumentResponseDTO.js';
import { DocumentWriteRequestDTO } from './dto/DocumentWriteRequestDTO.js';
import { DocumentWriteResponseDTO } from './dto/DocumentWriteResponseDTO.js';
import { SearchQueryDTO } from './dto/SearchQueryDTO.js';
import { SearchResponseDTO } from './dto/SearchResponseDTO.js';
import { SkillFileQueryDTO } from './dto/SkillFileQueryDTO.js';
import { SkillFileResponseDTO } from './dto/SkillFileResponseDTO.js';
import { SkillsQueryDTO } from './dto/SkillsQueryDTO.js';
import { SkillsResponseDTO } from './dto/SkillsResponseDTO.js';
import { KnowledgeBaseApiEndpoint } from './KnowledgeBaseApiEndpoint.js';

const RESULT = {
    kb: 'development',
    externalId: 'raw/2026-01-01-a-note.md',
    anchor: 'raw/2026-01-01-a-note.md#fact',
    title: 'A note',
    heading: 'Fact',
    snippet: 'A **pod** keeps its environment.',
    score: 0.016393,
    date: '2026-01-01',
    url: null,
    metadata: { type: 'gotcha' },
    computed: { area: 'raw' }
};

describe('KnowledgeBaseApiEndpoint', () => {
    let endpoint: KnowledgeBaseApiEndpoint;
    let get: ReturnType<typeof vi.spyOn>;
    let put: ReturnType<typeof vi.spyOn>;
    let request: ReturnType<typeof vi.spyOn>;

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        const client = PlatformTest.get<HttpProviderService<ExternalApi>>(HttpProviderService).get(ExternalApi.KnowledgeBaseApi);

        get = vi.spyOn(client, 'get');
        put = vi.spyOn(client, 'put');
        request = vi.spyOn(client, 'request');
        endpoint = PlatformTest.get<KnowledgeBaseApiEndpoint>(KnowledgeBaseApiEndpoint);
    });
    afterEach(PlatformTest.reset);
    afterEach(() => vi.restoreAllMocks());

    it('searches with the query as query-string parameters, leaving unset ones out', async () => {
        expect.assertions(3);

        get.mockResolvedValue({ mode: 'VECTOR', models: ['embeddinggemma:300m'], results: [RESULT] });

        const response = await endpoint.search(CommonUtils.buildModelStrict(SearchQueryDTO, { q: 'why does the pod keep its env?', limit: 8 }));

        expect(get).toHaveBeenCalledWith('/search', { params: { q: 'why does the pod keep its env?', limit: 8 } });
        expect(response).toBeInstanceOf(SearchResponseDTO);
        expect(response.results[0]).toEqual(expect.objectContaining({ anchor: RESULT.anchor, snippet: RESULT.snippet, metadata: RESULT.metadata, computed: RESULT.computed }));
    });

    it('sends the endpoint\'s model and weights as query-string parameters', async () => {
        expect.assertions(1);

        get.mockResolvedValue({ mode: 'HYBRID', models: ['qwen3-embedding:0.6b'], results: [] });

        await endpoint.search(CommonUtils.buildModelStrict(SearchQueryDTO, { q: 'q', kb: 'development', limit: 20, model: 'qwen3-embedding:0.6b', fullTextWeight: 0.3, vectorWeight: 1 }));

        expect(get).toHaveBeenCalledWith('/search', { params: { q: 'q', kb: 'development', limit: 20, model: 'qwen3-embedding:0.6b', fullTextWeight: 0.3, vectorWeight: 1 } });
    });

    it('sends a weight of 0, which drops a leg, rather than leaving it out', async () => {
        expect.assertions(1);

        get.mockResolvedValue({ mode: 'VECTOR', models: [], results: [] });

        await endpoint.search(CommonUtils.buildModelStrict(SearchQueryDTO, { q: 'q', fullTextWeight: 0, vectorWeight: 1 }));

        expect(get).toHaveBeenCalledWith('/search', { params: { q: 'q', fullTextWeight: 0, vectorWeight: 1 } });
    });

    it('reads a whole document by id and knowledge base', async () => {
        expect.assertions(3);

        get.mockResolvedValue({ kb: 'development', externalId: RESULT.externalId, title: 'A note', date: null, url: null, version: 'c1', metadata: {}, computed: { area: 'raw' }, content: '# A note' });

        const document = await endpoint.document(CommonUtils.buildModelStrict(DocumentQueryDTO, { id: RESULT.externalId, kb: 'development' }));

        expect(get).toHaveBeenCalledWith('/documents', { params: { id: RESULT.externalId, kb: 'development' } });
        expect(document).toBeInstanceOf(DocumentResponseDTO);
        expect(document).toEqual(expect.objectContaining({ content: '# A note', computed: { area: 'raw' } }));
    });

    it('lists the skills of a knowledge base', async () => {
        expect.assertions(3);

        get.mockResolvedValue({
            kb: 'development',
            revision: 'r1',
            skills: [{ path: 'writing-specs', name: 'writing-specs', description: 'd', frontmatter: { name: 'writing-specs' }, resources: [{ path: 'writing-specs/SKILL.md', size: 4, digest: 'sha256:aa' }] }]
        });

        const response = await endpoint.skills(CommonUtils.buildModelStrict(SkillsQueryDTO, { kb: 'development' }));

        expect(get).toHaveBeenCalledWith('/skills', { params: { kb: 'development' } });
        expect(response).toBeInstanceOf(SkillsResponseDTO);
        expect(response.skills[0].resources[0]).toEqual(expect.objectContaining({ path: 'writing-specs/SKILL.md', digest: 'sha256:aa' }));
    });

    it('reads one file of a skill by knowledge base and path', async () => {
        expect.assertions(3);

        get.mockResolvedValue({ kb: 'development', revision: 'r1', path: 'writing-specs/SKILL.md', size: 4, digest: 'sha256:aa', text: '# hi', blob: null });

        const file = await endpoint.skillFile(CommonUtils.buildModelStrict(SkillFileQueryDTO, { kb: 'development', path: 'writing-specs/SKILL.md' }));

        expect(get).toHaveBeenCalledWith('/skills/file', { params: { kb: 'development', path: 'writing-specs/SKILL.md' } });
        expect(file).toBeInstanceOf(SkillFileResponseDTO);
        expect(file).toEqual(expect.objectContaining({ text: '# hi', blob: null }));
    });

    it('lists a page of documents with the query as query-string parameters, leaving unset ones out', async () => {
        expect.assertions(4);

        get.mockResolvedValue({
            documents: [{ kb: 'development', path: RESULT.externalId, title: 'A note', version: 'c1', url: null, metadata: {}, computed: { area: 'raw' }, content: 'not declared' }],
            nextCursor: null
        });

        const page = await endpoint.list(CommonUtils.buildModelStrict(DocumentListQueryDTO, { kb: 'development', prefix: 'raw/', limit: 50 }));

        expect(get).toHaveBeenCalledWith('/documents/list', { params: { kb: 'development', prefix: 'raw/', limit: 50 } });
        expect(page).toBeInstanceOf(DocumentListResponseDTO);
        expect(page).toEqual(expect.objectContaining({
            documents: [expect.not.objectContaining({ content: expect.anything() })],
            nextCursor: null
        }));
        expect(page.documents[0].computed).toEqual({ area: 'raw' });
    });

    it('reads a document\'s links by id and knowledge base', async () => {
        expect.assertions(3);

        const forward = { kb: null, id: null, url: 'https://example.com/', anchor: null, origin: 'body', exists: null, reason: null, title: null };
        const backlink = { kb: 'development', id: 'raw/other.md', anchor: 'fact', origin: 'body', title: 'Other', metadata: { status: 'draft' }, computed: { area: 'raw' } };

        get.mockResolvedValue({ forward: [forward], backlinks: [backlink] });

        const links = await endpoint.links(CommonUtils.buildModelStrict(DocumentLinksQueryDTO, { id: RESULT.externalId, kb: 'development', include: 'metadata,computed' }));

        expect(get).toHaveBeenCalledWith('/documents/links', { params: { id: RESULT.externalId, kb: 'development', include: 'metadata,computed' } });
        expect(links).toBeInstanceOf(DocumentLinksResponseDTO);
        expect(links).toEqual(expect.objectContaining({ forward: [expect.objectContaining(forward)], backlinks: [expect.objectContaining(backlink)] }));
    });

    it('reads the link graph of a knowledge base, leaving undeclared fields out', async () => {
        expect.assertions(3);

        get.mockResolvedValue({
            nodes: [{ id: 'kb:development/a.md', kind: 'doc', kb: 'development', docId: 'a.md', title: 'A', in: 1, out: 0, external: 0, extra: 'not declared' }],
            links: [{ source: 'kb:development/b.md', target: 'kb:development/a.md', count: 1 }],
            orphans: [],
            hubs: [{ id: 'kb:development/a.md', in: 1 }]
        });

        const graph = await endpoint.graph(CommonUtils.buildModelStrict(DocumentsGraphQueryDTO, { kb: 'development' }));

        expect(get).toHaveBeenCalledWith('/documents/graph', { params: { kb: 'development' } });
        expect(graph).toBeInstanceOf(DocumentsGraphResponseDTO);
        expect(graph).toEqual(expect.objectContaining({
            nodes: [expect.not.objectContaining({ extra: expect.anything() })],
            links: [{ source: 'kb:development/b.md', target: 'kb:development/a.md', count: 1 }],
            hubs: [{ id: 'kb:development/a.md', in: 1 }]
        }));
    });

    it('reads the documents that depend on the given ones, with their frontmatter when it is asked for', async () => {
        expect.assertions(3);

        const dependent = { kb: 'other-kb', id: 'b.md', title: 'B', distance: 1, via: [{ kb: 'dev-kb', id: 'a.md' }], metadata: { status: 'final' } };

        get.mockResolvedValue({ dependents: [{ ...dependent, extra: 'not declared' }] });

        const response = await endpoint.impact(CommonUtils.buildModelStrict(DocumentsImpactQueryDTO, { kb: 'development', ids: ['a.md', 'c.md'], include: 'metadata' }));

        expect(get).toHaveBeenCalledWith('/documents/impact?kb=development&id=a.md&id=c.md&include=metadata');
        expect(response).toBeInstanceOf(DocumentsImpactResponseDTO);
        expect(response.dependents).toEqual([dependent]);
    });

    it('reads a knowledge base\'s conventions by its id, a knowledge base that names none answering nulls', async () => {
        expect.assertions(3);

        get.mockResolvedValue({ kb: 'development', path: null, markdown: null, version: null });

        const conventions = await endpoint.conventions(CommonUtils.buildModelStrict(ConventionsQueryDTO, { kb: 'development' }));

        expect(get).toHaveBeenCalledWith('/conventions', { params: { kb: 'development' } });
        expect(conventions).toBeInstanceOf(ConventionsResponseDTO);
        expect(conventions).toEqual(expect.objectContaining({ path: null, markdown: null }));
    });

    it('writes a whole document, naming the user it is for in On-Behalf-Of, sent once', async () => {
        expect.assertions(3);

        put.mockResolvedValue({ id: 'work/2026-10-20-x/spec.md', version: 'b2', commit: 'c2' });

        const response = await endpoint.writeDocument(CommonUtils.buildModelStrict(DocumentWriteRequestDTO, {
            kb: 'development',
            id: 'work/2026-10-20-x/spec.md',
            content: '# X',
            version: 'b1',
            message: 'why'
        }), 'radoslav');

        expect(put).toHaveBeenCalledWith(
            '/documents',
            { kb: 'development', id: 'work/2026-10-20-x/spec.md', content: '# X', version: 'b1', message: 'why' },
            { headers: { 'On-Behalf-Of': 'radoslav' }, retry: false }
        );
        expect(response).toBeInstanceOf(DocumentWriteResponseDTO);
        expect(response.version).toBe('b2');
    });

    it('deletes a document with a body, which DELETE carries here, naming the user it is for in On-Behalf-Of, sent once', async () => {
        expect.assertions(3);

        request.mockResolvedValue({ id: 'raw/a.md', commit: 'c3' });

        const response = await endpoint.deleteDocument(CommonUtils.buildModelStrict(DocumentDeleteRequestDTO, {
            kb: 'development',
            id: 'raw/a.md',
            version: 'b1',
            reason: 'mistake'
        }), 'radoslav');

        expect(request).toHaveBeenCalledWith({
            method: 'DELETE',
            url: '/documents',
            body: { kb: 'development', id: 'raw/a.md', version: 'b1', reason: 'mistake' },
            headers: { 'On-Behalf-Of': 'radoslav' },
            retry: false
        });
        expect(response).toBeInstanceOf(DocumentDeleteResponseDTO);
        expect(response.commit).toBe('c3');
    });
});
