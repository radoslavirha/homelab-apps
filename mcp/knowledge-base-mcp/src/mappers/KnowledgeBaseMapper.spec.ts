import { Serializer } from '@radoslavirha/tsed-common';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CommonUtils } from '@radoslavirha/utils';
import { ConventionsResponseDTO } from '../endpoints/knowledge-base-api/dto/ConventionsResponseDTO.js';
import { DocumentDeleteRequestDTO } from '../endpoints/knowledge-base-api/dto/DocumentDeleteRequestDTO.js';
import { DocumentDeleteResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentDeleteResponseDTO.js';
import { DocumentsGraphResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentsGraphResponseDTO.js';
import { DocumentsImpactResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentsImpactResponseDTO.js';
import { DocumentLinksResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentLinksResponseDTO.js';
import { DocumentListResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentListResponseDTO.js';
import { DocumentResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentResponseDTO.js';
import { DocumentWriteRequestDTO } from '../endpoints/knowledge-base-api/dto/DocumentWriteRequestDTO.js';
import { DocumentWriteResponseDTO } from '../endpoints/knowledge-base-api/dto/DocumentWriteResponseDTO.js';
import { SearchResponseDTO } from '../endpoints/knowledge-base-api/dto/SearchResponseDTO.js';
import { SearchResultDTO } from '../endpoints/knowledge-base-api/dto/SearchResultDTO.js';
import { Backlink } from '../models/Backlink.js';
import { ConventionsOutput } from '../models/ConventionsOutput.js';
import { CurrentDocument } from '../models/CurrentDocument.js';
import { DeleteInput } from '../models/DeleteInput.js';
import { DeleteOutput } from '../models/DeleteOutput.js';
import { DocumentDependent } from '../models/DocumentDependent.js';
import { DocumentReference } from '../models/DocumentReference.js';
import { ForwardLink } from '../models/ForwardLink.js';
import { ImpactOutput } from '../models/ImpactOutput.js';
import { LinkAuditOutput } from '../models/LinkAuditOutput.js';
import { LinksOutput } from '../models/LinksOutput.js';
import { ListOutput } from '../models/ListOutput.js';
import { ReadOutput } from '../models/ReadOutput.js';
import { SearchOutput } from '../models/SearchOutput.js';
import { WriteInput } from '../models/WriteInput.js';
import { WriteOutput } from '../models/WriteOutput.js';
import { WriteRefusal } from '../models/WriteRefusal.js';
import { KnowledgeBaseMapper } from './KnowledgeBaseMapper.js';

describe('KnowledgeBaseMapper', () => {
    let mapper: KnowledgeBaseMapper;

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        mapper = PlatformTest.get<KnowledgeBaseMapper>(KnowledgeBaseMapper);
    });
    afterEach(PlatformTest.reset);

    it('turns search results into hits, the document id under `id`, `metadata` and `computed` kept apart, and no `kb`: the endpoint is the knowledge base', () => {
        const response = Serializer.deserialize({
            mode: 'VECTOR',
            models: [],
            results: [{
                kb: 'development',
                externalId: 'notes/a.md',
                anchor: 'notes/a.md#fact',
                title: 'A',
                heading: 'Fact',
                snippet: 's',
                score: 0.5,
                date: '2026-01-01',
                url: 'https://example.test',
                metadata: { type: 'gotcha' },
                computed: { area: 'notes' }
            }]
        }, SearchResponseDTO);

        const output = mapper.toSearch(response);

        expect(output).toBeInstanceOf(SearchOutput);
        expect(output.hits).toEqual([expect.objectContaining({
            id: 'notes/a.md',
            anchor: 'notes/a.md#fact',
            title: 'A',
            heading: 'Fact',
            snippet: 's',
            date: '2026-01-01',
            metadata: { type: 'gotcha' },
            computed: { area: 'notes' }
        })]);
        expect(output.hits[0]).not.toHaveProperty('kb');
        // Not looked for, which is not the same as nothing found.
        expect(output.reserved).toBeUndefined();
    });

    it('turns the results for the reserved places into a list of their own, with the fields of a hit, and keeps an empty one', () => {
        const response = Serializer.deserialize({ mode: 'VECTOR', models: [], results: [] }, SearchResponseDTO);
        const reserved = Serializer.deserialize({
            kb: 'development',
            externalId: 'notes/b.md',
            anchor: 'notes/b.md#fact',
            title: 'B',
            heading: 'Fact',
            snippet: 's',
            score: 0.4,
            date: null,
            url: null,
            metadata: { type: 'gotcha' },
            computed: { area: 'notes' }
        }, SearchResultDTO);

        const output = mapper.toSearch(response, [reserved]);

        expect(output.hits).toEqual([]);
        expect(output.reserved).toEqual([{
            id: 'notes/b.md',
            anchor: 'notes/b.md#fact',
            title: 'B',
            heading: 'Fact',
            snippet: 's',
            date: null,
            metadata: { type: 'gotcha' },
            computed: { area: 'notes' }
        }]);
        expect(mapper.toSearch(response, []).reserved).toEqual([]);
    });

    it.each([
        ['id and title only', false, {}],
        ['the rest too when asked for', true, { version: 'b1', url: 'https://example.test', metadata: { status: 'draft' }, computed: { area: 'specs' } }]
    ])('turns a listing page into the tool\'s output, the path under `id` and no `kb`, the cursor kept: %s', (_, withMetadata, rest) => {
        const output = mapper.toList(Serializer.deserialize({
            documents: [{ kb: 'development', path: 'specs/a/spec.md', title: null, version: 'b1', url: 'https://example.test', metadata: { status: 'draft' }, computed: { area: 'specs' } }],
            nextCursor: 'next'
        }, DocumentListResponseDTO), withMetadata);

        expect(output).toBeInstanceOf(ListOutput);
        expect(output).toEqual({ documents: [{ id: 'specs/a/spec.md', title: null, ...rest }], nextCursor: 'next' });
    });

    it('turns a knowledge base\'s conventions into the tool\'s output, "publishes none" as empty markdown', () => {
        const some = mapper.toConventions(Serializer.deserialize({ kb: 'development', id: 'dev-kb', path: 'README.md', markdown: '# Rules', version: 'b1' }, ConventionsResponseDTO));
        const none = mapper.toConventions(Serializer.deserialize({ kb: 'development', id: 'dev-kb', path: null, markdown: null, version: null }, ConventionsResponseDTO));

        expect(some).toBeInstanceOf(ConventionsOutput);
        expect(some).toEqual({ id: 'dev-kb', path: 'README.md', markdown: '# Rules' });
        expect(none).toEqual({ id: 'dev-kb', path: null, markdown: '' });
    });

    it('gives a read document its markdown under `markdown`, never `content`, `metadata` and `computed` apart', () => {
        // A `content` key would make platform-mcp pass the result through as a finished MCP result.
        const document = Serializer.deserialize({
            kb: 'development',
            externalId: 'notes/a.md',
            title: 'A',
            date: null,
            url: null,
            version: 'c1',
            metadata: { area: 'as written' },
            computed: { area: 'notes' },
            content: '# A'
        }, DocumentResponseDTO);

        const output = mapper.toRead(document);

        expect(output).toBeInstanceOf(ReadOutput);
        expect(output).toEqual(expect.objectContaining({
            id: 'notes/a.md',
            title: 'A',
            date: null,
            metadata: { area: 'as written' },
            computed: { area: 'notes' },
            version: 'c1',
            markdown: '# A'
        }));
        expect(output).not.toHaveProperty('content');
    });

    it('turns a document\'s links into the tool\'s output, forward links with their existence and dead reason, backlinks without, both with the title and the metadata of the document behind them', () => {
        const output = mapper.toLinks(Serializer.deserialize({
            forward: [
                { kb: 'dev-kb', id: 'notes/a.md', url: null, anchor: 'fact', origin: 'body', exists: true, reason: null, title: 'Note A', metadata: { status: 'draft' }, computed: { area: 'notes' } },
                { kb: null, id: null, url: 'https://example.test', anchor: null, origin: 'body', exists: null, reason: null, title: null },
                { kb: 'dev-kb', id: 'notes/gone.md', url: null, anchor: null, origin: 'frontmatter:superseded_by', exists: false, reason: 'missing', title: null }
            ],
            backlinks: [{ kb: 'other-kb', id: 'notes/b.md', anchor: null, origin: 'body', title: 'Note B', metadata: { status: 'final' }, computed: { area: 'notes' } }]
        }, DocumentLinksResponseDTO), new Set(['dev-kb', 'other-kb']));

        expect(output).toBeInstanceOf(LinksOutput);
        expect(output.forward).toHaveLength(3);
        expect(output.forward[0]).toBeInstanceOf(ForwardLink);
        expect(output.forward).toEqual([
            expect.objectContaining({ kb: 'dev-kb', id: 'notes/a.md', anchor: 'fact', origin: 'body', exists: true, title: 'Note A', metadata: { status: 'draft' }, computed: { area: 'notes' } }),
            expect.objectContaining({ kb: null, id: null, url: 'https://example.test', exists: null, title: null }),
            expect.objectContaining({ id: 'notes/gone.md', origin: 'frontmatter:superseded_by', exists: false, reason: 'missing', title: null })
        ]);
        expect(output.backlinks[0]).toBeInstanceOf(Backlink);
        expect(output.backlinks).toEqual([expect.objectContaining({ kb: 'other-kb', id: 'notes/b.md', anchor: null, origin: 'body', title: 'Note B', metadata: { status: 'final' }, computed: { area: 'notes' } })]);
    });

    it('blanks the title, metadata and computed of a link into a knowledge base the caller may not read', () => {
        const output = mapper.toLinks(Serializer.deserialize({
            forward: [{ kb: 'secret-kb', id: 'notes/a.md', url: null, anchor: null, origin: 'body', exists: true, reason: null, title: 'A', metadata: { owner: 'x' }, computed: { area: 'notes' } }],
            backlinks: [{ kb: 'secret-kb', id: 'notes/b.md', anchor: null, origin: 'body', title: 'B', metadata: { owner: 'y' }, computed: { area: 'notes' } }]
        }, DocumentLinksResponseDTO), new Set(['dev-kb']));

        expect(output.forward[0]).toEqual(expect.objectContaining({ kb: 'secret-kb', id: 'notes/a.md', exists: true, title: null, metadata: null, computed: null }));
        expect(output.backlinks[0]).toEqual(expect.objectContaining({ kb: 'secret-kb', id: 'notes/b.md', title: null, metadata: null, computed: null }));
    });

    it('leaves metadata and computed out of such a link when they were not asked for', () => {
        const output = mapper.toLinks(Serializer.deserialize({
            forward: [{ kb: 'secret-kb', id: 'notes/a.md', url: null, anchor: null, origin: 'body', exists: true, reason: null, title: 'A' }],
            backlinks: [{ kb: 'secret-kb', id: 'notes/b.md', anchor: null, origin: 'body', title: 'B' }]
        }, DocumentLinksResponseDTO), new Set(['dev-kb']));

        for (const link of [...output.forward, ...output.backlinks]) {
            expect(link.title).toBeNull();
            expect(link.metadata).toBeUndefined();
            expect(link.computed).toBeUndefined();
        }
    });

    describe('toImpact', () => {
        const via = [{ kb: 'dev-kb', id: 'notes/a.md' }];

        it('turns the dependents into the tool\'s output, in the API\'s order, each with why it is listed', () => {
            const output = mapper.toImpact(Serializer.deserialize({
                dependents: [
                    { kb: 'other-kb', id: 'notes/b.md', title: 'Note B', distance: 1, via, metadata: { status: 'final' } },
                    { kb: 'dev-kb', id: 'notes/c.md', title: null, distance: 2, via: [...via, { kb: 'other-kb', id: 'notes/b.md' }], metadata: {} }
                ]
            }, DocumentsImpactResponseDTO), new Set(['dev-kb', 'other-kb']));

            expect(output).toBeInstanceOf(ImpactOutput);
            expect(output.dependents[0]).toBeInstanceOf(DocumentDependent);
            expect(output.dependents[0].via[0]).toBeInstanceOf(DocumentReference);
            expect(output.dependents).toEqual([
                expect.objectContaining({ kb: 'other-kb', id: 'notes/b.md', title: 'Note B', distance: 1, via: [expect.objectContaining(via[0])], metadata: { status: 'final' } }),
                expect.objectContaining({ kb: 'dev-kb', id: 'notes/c.md', title: null, distance: 2, via: [expect.objectContaining(via[0]), expect.objectContaining({ kb: 'other-kb', id: 'notes/b.md' })], metadata: {} })
            ]);
        });

        it('blanks title and metadata of a document in a knowledge base the caller may not read, and keeps where it is and why', () => {
            const output = mapper.toImpact(Serializer.deserialize({
                dependents: [{ kb: 'secret-kb', id: 'notes/b.md', title: 'B', distance: 1, via, metadata: { owner: 'x' } }]
            }, DocumentsImpactResponseDTO), new Set(['dev-kb']));

            expect(output.dependents).toEqual([
                expect.objectContaining({ kb: 'secret-kb', id: 'notes/b.md', title: null, distance: 1, via: [expect.objectContaining(via[0])], metadata: null })
            ]);
        });

        it('leaves metadata out when it was not asked for, whether the caller may read the document or not', () => {
            const output = mapper.toImpact(Serializer.deserialize({
                dependents: [{ kb: 'dev-kb', id: 'notes/b.md', title: 'B', distance: 1, via }, { kb: 'secret-kb', id: 'notes/c.md', title: 'C', distance: 1, via }]
            }, DocumentsImpactResponseDTO), new Set(['dev-kb']));

            expect(output.dependents.map(({ metadata }) => metadata)).toEqual([undefined, undefined]);
        });
    });

    describe('toLinkAudit', () => {
        const graph = Serializer.deserialize({
            nodes: [
                { id: 'kb:dev/a.md', kind: 'doc', kb: 'dev', docId: 'a.md', title: 'A', in: 2, out: 0 },
                { id: 'kb:dev/b.md', kind: 'doc', kb: 'dev', docId: 'b.md', in: 0, out: 2 },
                { id: 'kb:dev/gone.md', kind: 'missing', kb: 'dev', docId: 'gone.md', reason: 'outside-mirror' },
                { id: 'kb:secret', kind: 'hidden', kb: 'secret' }
            ],
            links: [
                { source: 'kb:dev/b.md', target: 'kb:dev/gone.md', count: 1 },
                { source: 'kb:secret', target: 'kb:dev/a.md', count: 1 },
                { source: 'kb:dev/a.md', target: 'kb:secret', count: 1 }
            ],
            orphans: [],
            hubs: [{ id: 'kb:dev/a.md', in: 2 }, { id: 'kb:secret', in: 1 }]
        }, DocumentsGraphResponseDTO);

        it('lists hubs by document id, a node that is no document left out, a missing title as null', () => {
            const output = mapper.toLinkAudit(graph, 'hubs');

            expect(output).toBeInstanceOf(LinkAuditOutput);
            expect(output).toEqual(expect.objectContaining({ kind: 'hubs', documents: [expect.objectContaining({ id: 'a.md', title: 'A' })], dead: [] }));
        });

        it('lists orphans by mode: none with a link in for incoming, none with a link out for outgoing', () => {
            expect(mapper.toLinkAudit(graph, 'orphans', 'incoming').documents).toEqual([expect.objectContaining({ id: 'b.md', title: null })]);
            expect(mapper.toLinkAudit(graph, 'orphans', 'outgoing').documents).toEqual([expect.objectContaining({ id: 'a.md' })]);
            expect(mapper.toLinkAudit(graph, 'orphans').documents).toEqual([]);
        });

        it('lists dead links from a document to a missing node only, never one from or to a hidden node', () => {
            expect(mapper.toLinkAudit(graph, 'dead')).toEqual(expect.objectContaining({
                documents: [],
                dead: [expect.objectContaining({ source: 'b.md', target: 'kb:dev/gone.md', reason: 'outside-mirror' })]
            }));
        });
    });

    it('turns a write into the API\'s request, a create without a version', () => {
        const request = mapper.toDocumentWriteRequest(CommonUtils.buildModelStrict(WriteInput, { id: 'users/jdoe/a/b.md', content: '# X' }), 'development');

        expect(request).toBeInstanceOf(DocumentWriteRequestDTO);
        expect(request).toEqual(expect.objectContaining({ kb: 'development', id: 'users/jdoe/a/b.md', content: '# X', version: undefined, message: undefined }));
    });

    it('turns a delete into the API\'s request', () => {
        const request = mapper.toDocumentDeleteRequest(CommonUtils.buildModelStrict(DeleteInput, { id: 'notes/a.md', version: 'b1', reason: 'mistake' }), 'development');

        expect(request).toBeInstanceOf(DocumentDeleteRequestDTO);
        expect(request).toEqual(expect.objectContaining({ kb: 'development', id: 'notes/a.md', version: 'b1', reason: 'mistake' }));
    });

    it('turns the API\'s answers to writes into the tools\' outputs, the new version kept for the next edit', () => {
        const document = mapper.toWrite(Serializer.deserialize({ id: 'specs/x/spec.md', version: 'b2', commit: 'c2' }, DocumentWriteResponseDTO));
        const deleted = mapper.toDelete(Serializer.deserialize({ id: 'notes/a.md', commit: 'c3' }, DocumentDeleteResponseDTO));

        expect(document).toBeInstanceOf(WriteOutput);
        expect(document).toEqual(expect.objectContaining({ id: 'specs/x/spec.md', version: 'b2', commit: 'c2' }));
        expect(deleted).toBeInstanceOf(DeleteOutput);
        expect(deleted).toEqual(expect.objectContaining({ id: 'notes/a.md', commit: 'c3' }));
    });

    it('turns a refusal into a conflict holding the document as it is now', () => {
        const refusal = mapper.toRefusal('It changed.', '# Now', 'b9');

        expect(refusal).toBeInstanceOf(WriteRefusal);
        expect(refusal).toEqual(expect.objectContaining({ statusCode: 409, code: 'E_MCP_TOOL_CONFLICT', message: 'It changed.' }));
        expect(refusal.current).toBeInstanceOf(CurrentDocument);
        expect(refusal.current).toEqual(expect.objectContaining({ content: '# Now', version: 'b9' }));
    });
});
