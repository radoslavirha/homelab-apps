import { describe, expect, it, vi, afterEach } from 'vitest';
import { KnowledgeBaseApiClient } from './KnowledgeBaseApiClient.js';

const okJson = (body: unknown): Response => new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
});

const mockFetch = (response: () => Response) => {
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(() => Promise.resolve(response()));
    Object.assign(globalThis, { fetch: fetchMock });
    return fetchMock;
};

const headersOf = (call: Parameters<typeof fetch>): Headers => new Headers(call[1]?.headers);

const emptyGraph = { nodes: [], links: [], orphans: [], hubs: [] };

afterEach(() => {
    vi.restoreAllMocks();
});

describe('KnowledgeBaseApiClient', () => {
    it('lists the knowledge bases with the token', async () => {
        expect.assertions(3);
        const fetchMock = mockFetch(() => okJson({ knowledgeBases: [] }));
        const client = new KnowledgeBaseApiClient('http://api.test', { getAccessToken: () => 'token-abc' });

        await expect(client.getKnowledgeBases()).resolves.toEqual({ knowledgeBases: [] });

        expect(fetchMock.mock.calls[0][0]).toBe('http://api.test/knowledge-bases');
        expect(headersOf(fetchMock.mock.calls[0]).get('Authorization')).toBe('Bearer token-abc');
    });

    it('sends no Authorization header without a token', async () => {
        expect.assertions(1);
        const fetchMock = mockFetch(() => okJson({ knowledgeBases: [] }));

        await new KnowledgeBaseApiClient('http://api.test', { getAccessToken: () => undefined }).getKnowledgeBases();

        expect(headersOf(fetchMock.mock.calls[0]).has('Authorization')).toBe(false);
    });

    it('hands out the answer to the access check as it is, and reports it to nobody', async () => {
        expect.assertions(5);
        const fetchMock = mockFetch(() => new Response('no', { status: 401 }));
        const onOutcome = vi.fn();
        const onTokenRefused = vi.fn();
        const client = new KnowledgeBaseApiClient('http://api.test', { getAccessToken: () => 'key-1', onOutcome, onTokenRefused });

        await expect(client.checkAccess()).resolves.toMatchObject({ status: 401 });

        expect(fetchMock.mock.calls[0][0]).toBe('http://api.test/knowledge-bases');
        expect(headersOf(fetchMock.mock.calls[0]).get('Authorization')).toBe('Bearer key-1');
        expect(onOutcome).not.toHaveBeenCalled();
        expect(onTokenRefused).not.toHaveBeenCalled();
    });

    it('names the token a 401 answered', async () => {
        expect.assertions(2);
        mockFetch(() => new Response('no', { status: 401 }));
        const onTokenRefused = vi.fn();
        const client = new KnowledgeBaseApiClient('http://api.test', { getAccessToken: () => 'key-1', onTokenRefused });

        await expect(client.getGraph()).rejects.toThrow('Request failed with 401');

        expect(onTokenRefused).toHaveBeenCalledExactlyOnceWith('key-1');
    });

    it.each([403, 500])('does not take a %i for a refused token', async status => {
        expect.assertions(2);
        mockFetch(() => new Response('no', { status }));
        const onTokenRefused = vi.fn();
        const client = new KnowledgeBaseApiClient('http://api.test', { getAccessToken: () => 'key-1', onTokenRefused });

        await expect(client.getGraph()).rejects.toThrow(`Request failed with ${status}`);

        expect(onTokenRefused).not.toHaveBeenCalled();
    });

    it('asks for the whole graph without a query', async () => {
        expect.assertions(1);
        const fetchMock = mockFetch(() => okJson(emptyGraph));

        await new KnowledgeBaseApiClient('http://api.test').getGraph();

        expect(fetchMock.mock.calls[0][0]).toBe('http://api.test/documents/graph');
    });

    it('passes the graph query on', async () => {
        expect.assertions(1);
        const fetchMock = mockFetch(() => okJson(emptyGraph));

        await new KnowledgeBaseApiClient('http://api.test').getGraph({
            kb: ['development', 'loxone'],
            include: ['metadata', 'computed'],
            around: 'kb:development/content/a.md',
            depth: 2,
            filter: ['metadata.type:spec', 'metadata.type:note']
        });

        expect(fetchMock.mock.calls[0][0]).toBe(
            'http://api.test/documents/graph?kb=development%2Cloxone&include=metadata%2Ccomputed&around=kb%3Adevelopment%2Fcontent%2Fa.md&depth=2&filter=metadata.type%3Aspec&filter=metadata.type%3Anote'
        );
    });

    it('asks for the facets of the knowledge bases', async () => {
        expect.assertions(3);
        const fetchMock = mockFetch(() => okJson({ facets: [] }));
        const client = new KnowledgeBaseApiClient('http://api.test');

        await client.getFacets();
        await client.getFacets(['development', 'loxone']);

        expect(fetchMock.mock.calls[0][0]).toBe('http://api.test/documents/facets');
        expect(fetchMock.mock.calls[1][0]).toBe('http://api.test/documents/facets?kb=development%2Cloxone');
        mockFetch(() => okJson({}));
        await expect(client.getFacets()).rejects.toThrow('missing facets array');
    });

    it('throws with the status and body of a refused request, and reports it', async () => {
        expect.assertions(2);
        mockFetch(() => new Response('no such document', { status: 404 }));
        const onOutcome = vi.fn();
        const client = new KnowledgeBaseApiClient('http://api.test', { onOutcome });

        await expect(client.getGraph({ around: 'x' })).rejects.toThrow('404: no such document');
        expect(onOutcome).toHaveBeenCalledTimes(1);
    });

    it('reports a request that never completed', async () => {
        expect.assertions(2);
        Object.assign(globalThis, { fetch: vi.fn().mockRejectedValue(new TypeError('Failed to fetch')) });
        const onOutcome = vi.fn();

        await expect(new KnowledgeBaseApiClient('http://api.test', { onOutcome }).getKnowledgeBases()).rejects.toThrow('Failed to fetch');
        expect(onOutcome).toHaveBeenCalledTimes(1);
    });

    it.each([
        ['knowledge bases', (client: KnowledgeBaseApiClient) => client.getKnowledgeBases()],
        ['graph', (client: KnowledgeBaseApiClient) => client.getGraph()]
    ])('rejects a malformed %s response', async (_name, call) => {
        expect.assertions(1);
        mockFetch(() => okJson({}));

        await expect(call(new KnowledgeBaseApiClient('http://api.test'))).rejects.toThrow('Malformed response');
    });
});
