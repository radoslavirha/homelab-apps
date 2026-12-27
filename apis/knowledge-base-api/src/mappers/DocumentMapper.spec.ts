import { CommonUtils } from '@radoslavirha/utils';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DocumentDependent } from '../models/DocumentDependent.js';
import { DocumentListItem } from '../models/DocumentListItem.js';
import { DocumentsGetResponse } from '../models/DocumentsGetResponse.js';
import { DocumentsGraphGetResponse } from '../models/DocumentsGraphGetResponse.js';
import { DocumentsImpactGetResponse } from '../models/DocumentsImpactGetResponse.js';
import { GraphHub } from '../models/GraphHub.js';
import { GraphLink } from '../models/GraphLink.js';
import { GraphNode } from '../models/GraphNode.js';
import { DocumentsListGetResponse } from '../models/DocumentsListGetResponse.js';
import type { RankedDependent } from '../services/ImpactService.js';
import type { LinkEdge } from '../services/LinkExtractorService.js';
import { DocumentBacklinkDTO } from '../storage/postgres/dto/DocumentBacklinkDTO.js';
import { DocumentDependentDTO } from '../storage/postgres/dto/DocumentDependentDTO.js';
import { DocumentForwardLinkDTO } from '../storage/postgres/dto/DocumentForwardLinkDTO.js';
import { DocumentLinkDTO } from '../storage/postgres/dto/DocumentLinkDTO.js';
import { DocumentReferenceDTO } from '../storage/postgres/dto/DocumentReferenceDTO.js';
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
            kb: 'development',
            externalId: 'work/a/spec.md',
            title: 'A',
            url: null,
            version: 'b1',
            metadata: { status: 'draft' },
            computed: { area: 'work' }
        });
        const response = mapper.storageToListResponse([row], 'next');

        expect(response).toBeInstanceOf(DocumentsListGetResponse);
        expect(response.documents[0]).toBeInstanceOf(DocumentListItem);
        expect(response).toEqual({
            documents: [{ kb: 'development', path: 'work/a/spec.md', title: 'A', url: null, version: 'b1', metadata: { status: 'draft' }, computed: { area: 'work' } }],
            nextCursor: 'next'
        });
    });

    it('maps link edges to storage rows, an external link\'s URL kept in `url` and an internal one with `url` null', () => {
        const edges: LinkEdge[] = [
            { targetKb: null, target: 'https://example.test/a', anchor: null, origin: 'body', state: 'external', dependency: false },
            { targetKb: 'dev', target: 'raw/b.md', anchor: 'top', origin: 'frontmatter:needs', state: 'kb', dependency: true },
            { targetKb: null, target: 'raw/c.md', anchor: null, origin: 'body', state: 'internal', dependency: false }
        ];
        const rows = mapper.linksToStorage(edges);

        expect(rows[0]).toBeInstanceOf(DocumentLinkDTO);
        expect(rows).toEqual([
            { targetKb: null, target: 'https://example.test/a', url: 'https://example.test/a', anchor: null, origin: 'body', state: 'external', dependency: false },
            { targetKb: 'dev', target: 'raw/b.md', url: null, anchor: 'top', origin: 'frontmatter:needs', state: 'kb', dependency: true },
            { targetKb: null, target: 'raw/c.md', url: null, anchor: null, origin: 'body', state: 'internal', dependency: false }
        ]);
    });

    it('maps a link graph to the GET /documents/graph response, a node keeping only what it has', () => {
        const response = mapper.graphToResponse({
            nodes: [
                { id: 'kb:dev/a.md', kind: 'doc', kb: 'dev', docId: 'a.md', title: 'A', in: 0, out: 1, external: 0 },
                { id: 'kb:dev/gone.md', kind: 'missing', kb: 'dev', docId: 'gone.md', reason: 'missing' },
                { id: 'kb:secret', kind: 'hidden', kb: 'secret' }
            ],
            links: [{ source: 'kb:dev/a.md', target: 'kb:dev/gone.md', count: 2 }],
            orphans: ['kb:dev/b.md'],
            hubs: [{ id: 'kb:dev/a.md', in: 3 }]
        });

        expect(response).toBeInstanceOf(DocumentsGraphGetResponse);
        expect(response.nodes[0]).toBeInstanceOf(GraphNode);
        expect(response.links[0]).toBeInstanceOf(GraphLink);
        expect(response.hubs[0]).toBeInstanceOf(GraphHub);
        expect(JSON.parse(JSON.stringify(response))).toEqual({
            nodes: [
                { id: 'kb:dev/a.md', kind: 'doc', kb: 'dev', docId: 'a.md', title: 'A', in: 0, out: 1, external: 0 },
                { id: 'kb:dev/gone.md', kind: 'missing', kb: 'dev', docId: 'gone.md', reason: 'missing' },
                { id: 'kb:secret', kind: 'hidden', kb: 'secret' }
            ],
            links: [{ source: 'kb:dev/a.md', target: 'kb:dev/gone.md', count: 2 }],
            orphans: ['kb:dev/b.md'],
            hubs: [{ id: 'kb:dev/a.md', in: 3 }]
        });
    });

    describe('impactToResponse', () => {
        // Sorted by link id, the two change places.
        const linkIds = [{ kb: 'a', linkId: 'z-link' }, { kb: 'b', linkId: 'y-link' }];
        const reference = (kb: string, externalId: string): DocumentReferenceDTO => CommonUtils.buildModelStrict(DocumentReferenceDTO, { kb, externalId });
        const ranked = (kb: string, externalId: string, distance: number, dependsOn: DocumentReferenceDTO[] = [reference('a', 'x.md')]): RankedDependent => ({
            document: CommonUtils.buildModelStrict(DocumentDependentDTO, { kb, externalId, title: 'T', metadata: { type: 'spec' }, dependsOn }),
            distance
        });

        it('names knowledge bases by link id and sorts by distance, knowledge base and path, `via` too', () => {
            const response = mapper.impactToResponse([
                ranked('a', 'far.md', 2, [reference('a', 'n.md'), reference('a', 'm.md'), reference('b', 'n.md')]),
                ranked('a', 'n.md', 1),
                ranked('a', 'm.md', 1),
                ranked('b', 'n.md', 1)
            ], linkIds, new Set(['a', 'b']), false);

            expect(response).toBeInstanceOf(DocumentsImpactGetResponse);
            expect(response.dependents[0]).toBeInstanceOf(DocumentDependent);
            expect(response.dependents.map(({ kb, id, distance }) => [kb, id, distance])).toEqual([
                ['y-link', 'n.md', 1],
                ['z-link', 'm.md', 1],
                ['z-link', 'n.md', 1],
                ['z-link', 'far.md', 2]
            ]);
            expect(response.dependents[3].via).toEqual([{ kb: 'y-link', id: 'n.md' }, { kb: 'z-link', id: 'm.md' }, { kb: 'z-link', id: 'n.md' }]);
        });

        it('carries metadata only when asked for, and nothing but ids of a knowledge base the caller may not read', () => {
            const dependents = [ranked('a', 'm.md', 1), ranked('b', 'n.md', 2)];
            const [plain] = mapper.impactToResponse(dependents, linkIds, new Set(['a']), false).dependents;
            const [visible, hidden] = mapper.impactToResponse(dependents, linkIds, new Set(['a']), true).dependents;

            expect([plain.title, plain.metadata]).toEqual(['T', undefined]);
            expect(visible.metadata).toEqual({ type: 'spec' });
            expect(hidden).toEqual({ kb: 'y-link', id: 'n.md', title: null, distance: 2, via: [{ kb: 'z-link', id: 'x.md' }], metadata: null });
        });
    });

    describe('linksToResponse', () => {
        const linkIds = [{ kb: 'development', linkId: 'dev-link' }, { kb: 'other', linkId: 'other-link' }];
        const readable = new Set(['development', 'other']);
        const none = { metadata: false, computed: false };
        const forward = (overrides: Partial<DocumentForwardLinkDTO>): DocumentForwardLinkDTO => CommonUtils.buildModelStrict(DocumentForwardLinkDTO, {
            targetKb: null,
            target: 'raw/b.md',
            url: null,
            anchor: null,
            origin: 'body',
            state: 'internal',
            targetExists: true,
            title: 'B',
            ...overrides
        });

        it('marks an existing same-KB target as existing under the KB\'s own link id', () => {
            const response = mapper.linksToResponse('development', [forward({})], [], linkIds, readable, none);

            expect(response.forward).toEqual([{ kb: 'dev-link', id: 'raw/b.md', url: null, anchor: null, origin: 'body', exists: true, reason: null, title: 'B' }]);
        });

        it('gives `missing` for a target that is not indexed', () => {
            const response = mapper.linksToResponse('development', [forward({ targetExists: false })], [], linkIds, readable, none);

            expect(response.forward[0]).toEqual(expect.objectContaining({ exists: false, reason: 'missing' }));
        });

        it('gives `unknown-kb` for a `kb:` link whose KB is not served', () => {
            const response = mapper.linksToResponse('development', [forward({ targetKb: 'nowhere', state: 'kb', targetExists: false })], [], linkIds, readable, none);

            expect(response.forward[0]).toEqual(expect.objectContaining({ kb: 'nowhere', exists: false, reason: 'unknown-kb' }));
        });

        it('gives `outside-mirror` for a link climbing out of its mirror folder', () => {
            const response = mapper.linksToResponse('development', [forward({ state: 'outside-mirror', targetExists: false })], [], linkIds, readable, none);

            expect(response.forward[0]).toEqual(expect.objectContaining({ exists: false, reason: 'outside-mirror' }));
        });

        it('gives a link with a reason no title, though the row carries one', () => {
            const response = mapper.linksToResponse('development', [forward({ state: 'outside-mirror', targetExists: false, title: 'B' })], [], linkIds, readable, none);

            expect(response.forward[0]).toEqual(expect.objectContaining({ reason: 'outside-mirror', title: null }));
        });

        it('gives an external link `exists: null`, its URL and no id or KB', () => {
            const response = mapper.linksToResponse('development', [forward({ state: 'external', target: 'https://example.test/a', url: 'https://example.test/a', targetExists: false })], [], linkIds, readable, none);

            expect(response.forward[0]).toEqual({ kb: null, id: null, url: 'https://example.test/a', anchor: null, origin: 'body', exists: null, reason: null, title: null });
        });

        it('maps a backlink\'s config KB id to its link id', () => {
            const backlink = CommonUtils.buildModelStrict(DocumentBacklinkDTO, { kb: 'other', externalId: 'raw/x.md', anchor: 'a', origin: 'body', title: 'X' });
            const response = mapper.linksToResponse('development', [], [backlink], linkIds, readable, none);

            expect(response.backlinks).toEqual([{ kb: 'other-link', id: 'raw/x.md', anchor: 'a', origin: 'body', title: 'X' }]);
        });

        it('carries metadata and computed only when asked for', () => {
            const link = forward({ metadata: { type: 'spec' }, computed: { area: 'raw' } });

            expect(mapper.linksToResponse('development', [link], [], linkIds, readable, none).forward[0].metadata).toBeUndefined();
            expect(mapper.linksToResponse('development', [link], [], linkIds, readable, { metadata: true, computed: true }).forward[0])
                .toEqual(expect.objectContaining({ metadata: { type: 'spec' }, computed: { area: 'raw' } }));
        });

        it('gives null title, metadata and computed for a document in a knowledge base the caller may not read', () => {
            const link = forward({ targetKb: 'other-link', state: 'kb', metadata: { type: 'spec' }, computed: {} });
            const backlink = CommonUtils.buildModelStrict(DocumentBacklinkDTO, { kb: 'other', externalId: 'raw/x.md', anchor: null, origin: 'body', title: 'X', metadata: { a: 1 }, computed: {} });
            const response = mapper.linksToResponse('development', [link], [backlink], linkIds, new Set(['development']), { metadata: true, computed: true });

            expect(response.forward[0]).toEqual(expect.objectContaining({ title: null, metadata: null, computed: null }));
            expect(response.backlinks[0]).toEqual(expect.objectContaining({ title: null, metadata: null, computed: null }));
        });
    });
});
