import { describe, expect, it, vi, afterEach, beforeEach } from 'vitest';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import type { AuthClient } from '@radoslavirha/ui-auth';
import { App } from './App.js';
import type { RuntimeConfig } from './runtime/RuntimeConfig.js';

/** The OIDC provider would call the IdP on mount, so the hook and the provider are faked. The one for an API key is real. */
const { useAuth } = vi.hoisted(() => ({ useAuth: vi.fn() }));
vi.mock('@radoslavirha/ui-auth', async importOriginal => {
    const actual = await importOriginal<typeof import('@radoslavirha/ui-auth')>();
    return {
        ...actual,
        useAuth,
        AuthProvider: ({ client, children }: { client: AuthClient; children: ReactNode }) => client instanceof actual.LocalApiKeyAuthClient
            ? <actual.AuthProvider client={client}>{children}</actual.AuthProvider>
            : children
    };
});

/** jsdom has no canvas for the force graph; the page is tested without drawing, and a tap is the captured handler. */
const { renderer } = vi.hoisted(() => ({ renderer: { tap: undefined as ((nodeId: string) => void) | undefined } }));
vi.mock('./graph/ForceGraphRenderer.js', () => ({
    ForceGraphRenderer: class {
        public mount(): void {}
        public onNodeTap(handler: (nodeId: string) => void): void {
            renderer.tap = handler;
        }
        public render(): void {}
        public select(): void {}
        public highlight(): void {}
        public focus(): void {}
        public fit(): void {}
        public zoomIn(): void {}
        public zoomOut(): void {}
        public destroy(): void {}
    }
}));

const session = {
    state: 'authenticated',
    username: 'jdoe',
    roles: [],
    login: vi.fn(),
    logout: vi.fn(),
    getAccessToken: () => 'token-abc'
};

const config = (overrides: Partial<RuntimeConfig> = {}): RuntimeConfig => ({
    apiBaseURL: 'https://api.server.home/kb',
    basePath: '/',
    auth: { type: 'unauthenticated' },
    ...overrides
});

const okJson = (body: unknown): Response => new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' }
});

const graph = {
    nodes: [{ id: 'kb:loxone', kind: 'hidden', kb: 'loxone' }],
    links: [],
    orphans: [],
    hubs: []
};

const noFacets = { facets: [] };

/** The three reads of the page: knowledge bases, facets and the graph. */
const serve = (url: string | URL | Request, knowledgeBases: unknown, facets: unknown, graphBody: unknown): Promise<Response> => {
    const text = String(url);
    if (text.endsWith('/knowledge-bases')) return Promise.resolve(okJson(knowledgeBases));
    if (text.endsWith('/documents/facets')) return Promise.resolve(okJson(facets));
    return Promise.resolve(okJson(graphBody));
};

const answer = (url: string | URL | Request): Promise<Response> => serve(url, { knowledgeBases: [] }, noFacets, graph);

const mockFetch = () => {
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(answer);
    Object.assign(globalThis, { fetch: fetchMock });
    return fetchMock;
};

const summary = 'Nodes: 1 of 1, links: 0 of 0';

const docId = 'kb:development/content/a.md';

const docKnowledgeBases = {
    knowledgeBases: [{
        id: 'dev',
        linkId: 'development',
        level: 'READER',
        source: 'GIT',
        git: { webUrl: 'https://github.com/jdoe/kb', branch: 'main', contentRoot: 'content/' }
    }]
};

const docGraph = {
    nodes: [{ id: docId, kind: 'doc', kb: 'development', docId: 'content/a.md', title: 'A' }],
    links: [],
    orphans: [],
    hubs: []
};

const answerDoc = (url: string | URL | Request): Promise<Response> => serve(url, docKnowledgeBases, noFacets, docGraph);

const neighbourhoodUrl =
    `https://api.server.home/kb/documents/graph?include=metadata%2Ccomputed%2Cexternal&around=${encodeURIComponent(docId)}&depth=2`;

/** Renders a graph of one document and taps it; a navigation would go to the returned spy. */
const tapDocument = async (fetchImpl: typeof answerDoc = answerDoc) => {
    useAuth.mockReturnValue(session);
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(fetchImpl);
    Object.assign(globalThis, { fetch: fetchMock });
    // An earlier test's handler belongs to its unmounted page.
    renderer.tap = undefined;
    render(<App config={config()} />);
    await screen.findByText(summary);
    // The canvas registers its tap handler in an effect, which can run after the summary is on screen.
    const tap = await vi.waitFor(() => {
        if (renderer.tap === undefined) throw new Error('The graph canvas has no tap handler yet');
        return renderer.tap;
    });
    const assign = vi.fn();
    vi.stubGlobal('location', { ...window.location, assign });
    act(() => tap(docId));
    return { fetchMock, assign };
};

/** Adds a filter on a field, ticks one value and closes the menu. */
const pickFacet = async (key: string, value: string) => {
    await userEvent.click(screen.getByRole('button', { name: '+ Filter' }));
    await userEvent.click(screen.getByRole('button', { name: key }));
    await userEvent.click(screen.getByRole('checkbox', { name: value }));
    await userEvent.keyboard('{Escape}');
};

afterEach(() => {
    window.localStorage.clear();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    window.history.replaceState(null, '', '/');
});

describe('<App />', () => {
    describe('when the sign-in service cannot be reached', () => {
        const unreachable = () => Promise.reject(new TypeError('Failed to fetch'));

        it('tells the user that Sign in failed', async () => {
            const login = vi.fn(unreachable);
            useAuth.mockReturnValue({ ...session, state: 'anonymous', username: undefined, login });
            Object.assign(globalThis, { fetch: vi.fn<typeof fetch>().mockImplementation(answer) });
            render(<App config={config()} />);

            await userEvent.click(await screen.findByRole('button', { name: /sign in/i }));

            expect(login).toHaveBeenCalled();
            expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach the sign-in service');
        });

        it('tells the user that Log out failed', async () => {
            const logout = vi.fn(unreachable);
            useAuth.mockReturnValue({ ...session, logout });
            Object.assign(globalThis, { fetch: vi.fn<typeof fetch>().mockImplementation(answer) });
            render(<App config={config()} />);

            await userEvent.click(await screen.findByRole('button', { name: /log out/i }));

            expect(logout).toHaveBeenCalled();
            expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach the sign-in service');
        });

        it('keeps saying that Log out failed after the local user is gone', async () => {
            // The real sign-out drops the local user before it builds the redirect.
            const logout = vi.fn(() => {
                useAuth.mockReturnValue({ ...session, state: 'anonymous', username: undefined });
                return unreachable();
            });
            useAuth.mockReturnValue({ ...session, logout });
            Object.assign(globalThis, { fetch: vi.fn<typeof fetch>().mockImplementation(answer) });
            render(<App config={config()} />);

            await userEvent.click(await screen.findByRole('button', { name: /log out/i }));

            expect(await screen.findByRole('alert')).toHaveTextContent('You may still be signed in');
            expect(screen.queryByRole('button', { name: /log out/i })).not.toBeInTheDocument();
        });
    });

    it('loads the graph with no sign-in and no token when unauthenticated', async () => {
        expect.assertions(4);
        useAuth.mockReturnValue({ ...session, state: 'unauthenticated', username: undefined, getAccessToken: () => undefined });
        const fetchMock = mockFetch();

        render(<App config={config()} />);

        expect(await screen.findByText(summary)).toBeInTheDocument();
        expect(fetchMock.mock.calls.map(call => call[0])).toEqual([
            'https://api.server.home/kb/knowledge-bases',
            'https://api.server.home/kb/documents/facets',
            'https://api.server.home/kb/documents/graph?include=metadata%2Ccomputed%2Cexternal'
        ]);
        expect(new Headers(fetchMock.mock.calls[0][1]?.headers).has('Authorization')).toBe(false);
        expect(screen.queryByRole('button', { name: /log out/i })).not.toBeInTheDocument();
    });

    it('shows a signed-in user the graph and the log out control', async () => {
        expect.assertions(3);
        useAuth.mockReturnValue(session);
        mockFetch();

        render(<App config={config()} />);

        expect(await screen.findByText(summary)).toBeInTheDocument();
        expect(screen.getByText('jdoe')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /log out/i })).toBeInTheDocument();
    });

    it('shows an anonymous visitor the sign-in page and loads nothing', async () => {
        expect.assertions(2);
        useAuth.mockReturnValue({ ...session, state: 'anonymous' });
        const fetchMock = mockFetch();

        render(<App config={config()} />);

        expect(await screen.findByRole('button', { name: /sign in/i })).toBeInTheDocument();
        expect(fetchMock).not.toHaveBeenCalled();
    });

    it('renders neither the app nor the sign-in page while the answer is unknown', () => {
        useAuth.mockReturnValue({ ...session, state: 'loading' });
        mockFetch();

        render(<App config={config()} />);

        expect(screen.queryByRole('button', { name: /sign in/i })).not.toBeInTheDocument();
        expect(screen.queryByRole('heading', { name: 'Link graph' })).not.toBeInTheDocument();
    });

    it('redirects an unknown route to the graph, under the base path', async () => {
        expect.assertions(2);
        useAuth.mockReturnValue(session);
        mockFetch();
        window.history.replaceState(null, '', '/knowledge-base/nope');

        render(<App config={config({ basePath: '/knowledge-base' })} />);

        expect(await screen.findByRole('heading', { name: 'Link graph' })).toBeInTheDocument();
        expect(window.location.pathname).toBe('/knowledge-base');
    });

    it('only selects a tapped document and opens nothing', async () => {
        expect.assertions(2);

        const { assign } = await tapDocument();

        expect(screen.getByRole('complementary', { name: 'Selected node' })).toBeInTheDocument();
        expect(assign).not.toHaveBeenCalled();
    });

    it('loads the neighbourhood of the selected document', async () => {
        expect.assertions(1);
        const { fetchMock } = await tapDocument();

        await userEvent.click(screen.getByRole('button', { name: 'Show neighbourhood' }));

        expect(fetchMock.mock.calls.map(call => call[0])).toContain(neighbourhoodUrl);
    });

    it('returns to the whole graph after a neighbourhood fails to load', async () => {
        expect.assertions(3);
        await tapDocument(url => String(url) === neighbourhoodUrl
            ? Promise.resolve(new Response('no such node', { status: 404 }))
            : answerDoc(url));

        await userEvent.click(screen.getByRole('button', { name: 'Show neighbourhood' }));
        expect(await screen.findByRole('alert')).toHaveTextContent('404');

        await userEvent.click(screen.getByRole('button', { name: 'Whole graph' }));

        expect(await screen.findByText(summary)).toBeInTheDocument();
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('finds a document by title and selects the one picked', async () => {
        expect.assertions(2);
        useAuth.mockReturnValue(session);
        Object.assign(globalThis, { fetch: vi.fn<typeof fetch>().mockImplementation(answerDoc) });
        render(<App config={config()} />);
        await screen.findByText(summary);

        await userEvent.type(screen.getByRole('searchbox'), 'a.md');
        expect(screen.getByRole('status')).toHaveTextContent('1 match');
        await userEvent.click(screen.getByRole('button', { name: /content\/a\.md/ }));

        expect(screen.getByRole('complementary', { name: 'Selected node' })).toBeInTheDocument();
    });

    it('lists dead links and selects the source of a clicked one', async () => {
        expect.assertions(3);
        useAuth.mockReturnValue(session);
        const goneId = 'kb:development/content/gone.md';
        const deadGraph = {
            nodes: [
                { id: docId, kind: 'doc', kb: 'development', docId: 'content/a.md', title: 'A', metadata: { type: 'spec' } },
                { id: goneId, kind: 'missing', kb: 'development', docId: 'content/gone.md', reason: 'missing' }
            ],
            links: [{ source: docId, target: goneId, count: 1 }],
            orphans: [],
            hubs: []
        };
        Object.assign(globalThis, {
            fetch: vi.fn<typeof fetch>().mockImplementation(url => serve(url, docKnowledgeBases, noFacets, deadGraph))
        });
        render(<App config={config()} />);

        await userEvent.click(await screen.findByRole('button', { name: 'Dead links (1)' }));
        await userEvent.click(screen.getByRole('button', { name: /content\/gone\.md/ }));

        expect(screen.getByText(/^Nodes: 2 of 2/)).toBeInTheDocument();
        expect(screen.getByRole('complementary', { name: 'Selected node' })).toBeInTheDocument();
        await userEvent.click(within(screen.getByRole('complementary', { name: 'Selected node' })).getByRole('button', { name: 'Close' }));
        expect(screen.queryByRole('complementary', { name: 'Selected node' })).not.toBeInTheDocument();
    });

    it('lists only the dead links of the documents the facet filter returns', async () => {
        expect.assertions(1);
        useAuth.mockReturnValue(session);
        const bId = 'kb:development/content/b.md';
        const goneA = 'kb:development/content/gone-a.md';
        const goneB = 'kb:development/content/gone-b.md';
        const facets = { facets: [{ source: 'metadata', key: 'type', distinct: 2, values: [{ value: 'spec', count: 1 }, { value: 'plan', count: 1 }] }] };
        const whole = {
            nodes: [
                { id: docId, kind: 'doc', kb: 'development', docId: 'content/a.md', title: 'A' },
                { id: bId, kind: 'doc', kb: 'development', docId: 'content/b.md', title: 'B' },
                { id: goneA, kind: 'missing', kb: 'development', docId: 'content/gone-a.md', reason: 'missing' },
                { id: goneB, kind: 'missing', kb: 'development', docId: 'content/gone-b.md', reason: 'missing' }
            ],
            links: [{ source: docId, target: goneA, count: 1 }, { source: bId, target: goneB, count: 1 }],
            orphans: [],
            hubs: []
        };
        const filtered = { nodes: [whole.nodes[0], whole.nodes[2]], links: [whole.links[0]], orphans: [], hubs: [] };
        Object.assign(globalThis, {
            fetch: vi.fn<typeof fetch>().mockImplementation(url =>
                serve(url, docKnowledgeBases, facets, String(url).includes('filter=') ? filtered : whole))
        });
        render(<App config={config()} />);
        await screen.findByText(/^Nodes: 4 of 4/);

        await pickFacet('type', 'spec');
        await screen.findByText(/^Nodes: 2 of 2/);

        expect(screen.getByRole('button', { name: /^Dead links/ })).toHaveTextContent('Dead links (1)');
    });

    it('sends the picked facet to the API and draws what it returns', async () => {
        expect.assertions(3);
        useAuth.mockReturnValue(session);
        const facets = { facets: [{ source: 'metadata', key: 'type', distinct: 2, values: [{ value: 'spec', count: 1 }, { value: 'plan', count: 1 }] }] };
        const twoDocs = {
            ...docGraph,
            nodes: [...docGraph.nodes, { id: 'kb:development/content/b.md', kind: 'doc', kb: 'development', docId: 'content/b.md', title: 'B' }]
        };
        const fetchMock = vi.fn<typeof fetch>().mockImplementation(url =>
            serve(url, docKnowledgeBases, facets, String(url).includes('filter=') ? docGraph : twoDocs));
        Object.assign(globalThis, { fetch: fetchMock });
        render(<App config={config()} />);
        await screen.findByText(/^Nodes: 2 of 2/);

        await pickFacet('type', 'plan');

        expect(await screen.findByText(/^Nodes: 1 of 1/)).toBeInTheDocument();
        expect(fetchMock.mock.calls.map(call => String(call[0])))
            .toContain('https://api.server.home/kb/documents/graph?include=metadata%2Ccomputed%2Cexternal&filter=metadata.type%3Aplan');
        expect(screen.getByRole('button', { name: 'type: plan' })).toBeInTheDocument();
    });

    it('sends a multi-line facet value as one filter parameter', async () => {
        expect.assertions(1);
        useAuth.mockReturnValue(session);
        const value = 'First line\nsecond line';
        const facets = { facets: [{ source: 'metadata', key: 'description', distinct: 1, values: [{ value, count: 1 }] }] };
        const fetchMock = vi.fn<typeof fetch>().mockImplementation(url => serve(url, docKnowledgeBases, facets, docGraph));
        Object.assign(globalThis, { fetch: fetchMock });
        render(<App config={config()} />);
        await screen.findByText(summary);

        await pickFacet('description', value);

        await vi.waitFor(() => expect(fetchMock.mock.calls.map(call => String(call[0]))).toContain(
            `https://api.server.home/kb/documents/graph?include=metadata%2Ccomputed%2Cexternal&${new URLSearchParams({ filter: `metadata.description:${value}` })}`
        ));
    });

    it('draws external links only once they are turned on', async () => {
        expect.assertions(2);
        useAuth.mockReturnValue(session);
        const url = 'https://example.test/a';
        const linking = {
            ...docGraph,
            nodes: [...docGraph.nodes, { id: url, kind: 'external', in: 1 }],
            links: [{ source: docId, target: url, count: 1 }]
        };
        Object.assign(globalThis, {
            fetch: vi.fn<typeof fetch>().mockImplementation(request =>
                serve(request, docKnowledgeBases, noFacets, linking))
        });
        render(<App config={config()} />);

        expect(await screen.findByText('Nodes: 1 of 2, links: 0 of 1')).toBeInTheDocument();
        await userEvent.click(screen.getByRole('button', { name: 'Display' }));
        await userEvent.click(screen.getByRole('checkbox', { name: 'Show external links' }));

        expect(screen.getByText('Nodes: 2 of 2, links: 1 of 1')).toBeInTheDocument();
    });

    it('loads again once the recovery probe clears the banner', async () => {
        expect.assertions(3);
        vi.useFakeTimers({ shouldAdvanceTime: true });
        useAuth.mockReturnValue(session);
        const fetchMock = vi.fn<typeof fetch>()
            .mockResolvedValueOnce(new Response('boom', { status: 503 }))
            .mockResolvedValueOnce(new Response('boom', { status: 503 }))
            .mockImplementation(answer);
        Object.assign(globalThis, { fetch: fetchMock });

        render(<App config={config()} />);

        expect(await screen.findByText(/having problems — retrying/)).toBeInTheDocument();

        await act(async () => { await vi.advanceTimersByTimeAsync(120_000); });

        expect(await screen.findByText(summary)).toBeInTheDocument();
        expect(screen.queryByText(/having problems/)).not.toBeInTheDocument();
    });

    it('does not reload in a loop when the graph fails and the knowledge bases answer after it', async () => {
        expect.assertions(1);
        useAuth.mockReturnValue(session);
        // /documents/graph fails at once; /knowledge-bases answers 200 a moment later.
        const fetchMock = vi.fn<typeof fetch>().mockImplementation(url => String(url).endsWith('/knowledge-bases')
            ? new Promise(resolve => setTimeout(() => resolve(okJson({ knowledgeBases: [] })), 20))
            : Promise.resolve(String(url).endsWith('/documents/facets') ? okJson(noFacets) : new Response('boom', { status: 500 })));
        Object.assign(globalThis, { fetch: fetchMock });

        render(<App config={config()} />);
        await screen.findByRole('alert');
        // No recovery probe has run yet (its first attempt is 2 s away), so nothing may load again.
        await new Promise(resolve => setTimeout(resolve, 500));

        const graphCalls = fetchMock.mock.calls.filter(call => String(call[0]).includes('/documents/graph'));
        expect(graphCalls).toHaveLength(1);
    });

    it('previews a document only the neighbourhood holds, indexed after the whole graph loaded', async () => {
        expect.assertions(1);
        HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true; };
        HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.open = false; };
        const newId = 'kb:development/content/new.md';
        const neighbourhood = {
            nodes: [...docGraph.nodes, { id: newId, kind: 'doc', kb: 'development', docId: 'content/new.md', title: 'New' }],
            links: [{ source: docId, target: newId, count: 1 }],
            orphans: [],
            hubs: []
        };
        await tapDocument(url => {
            if (String(url) === neighbourhoodUrl) return Promise.resolve(okJson(neighbourhood));
            if (String(url).includes('/documents?')) {
                return Promise.resolve(okJson({ kb: 'dev', externalId: 'content/new.md', title: 'New', content: '# New document' }));
            }
            return answerDoc(url);
        });
        await userEvent.click(screen.getByRole('button', { name: 'Show neighbourhood' }));
        await screen.findByText(/^Nodes: 2 of 2/);
        act(() => renderer.tap!(newId));

        await userEvent.click(screen.getByRole('button', { name: 'Preview' }));

        expect(await screen.findByRole('heading', { name: 'New document' })).toBeInTheDocument();
    });

    it('follows a preview link to a document the facet filter removed from the graph', async () => {
        expect.assertions(1);
        HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true; };
        HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.open = false; };
        useAuth.mockReturnValue(session);
        const facets = { facets: [{ source: 'metadata', key: 'type', distinct: 2, values: [{ value: 'spec', count: 1 }, { value: 'plan', count: 1 }] }] };
        const otherId = 'kb:development/content/b.md';
        const whole = {
            nodes: [...docGraph.nodes, { id: otherId, kind: 'doc', kb: 'development', docId: 'content/b.md', title: 'B' }],
            links: [{ source: docId, target: otherId, count: 1 }],
            orphans: [],
            hubs: []
        };
        const documents: Record<string, string> = { 'content/a.md': '# A\n\n[to B](b.md)', 'content/b.md': '# Filtered out document' };
        const fetchMock = vi.fn<typeof fetch>().mockImplementation(url => {
            const text = String(url);
            if (text.includes('/documents?')) {
                const externalId = new URL(text).searchParams.get('id') ?? '';
                return Promise.resolve(okJson({ kb: 'dev', externalId, title: externalId, content: documents[externalId] }));
            }
            // The filter leaves A alone: B is gone from the graph the page draws.
            return serve(url, docKnowledgeBases, facets, text.includes('filter=') ? { ...docGraph } : whole);
        });
        Object.assign(globalThis, { fetch: fetchMock });
        renderer.tap = undefined;
        render(<App config={config()} />);
        await screen.findByText(/^Nodes: 2 of 2/);

        await pickFacet('type', 'spec');
        await screen.findByText(/^Nodes: 1 of 1/);
        act(() => renderer.tap!(docId));
        await userEvent.click(screen.getByRole('button', { name: 'Preview' }));
        await userEvent.click(await screen.findByRole('button', { name: 'to B' }));

        expect(await screen.findByRole('heading', { name: 'Filtered out document' })).toBeInTheDocument();
    });

    describe('the filters in the address and in the browser', () => {
        const SAVED = 'knowledge-base-ui.graph-filter';
        const facets = { facets: [{ source: 'metadata', key: 'type', distinct: 2, values: [{ value: 'spec', count: 1 }, { value: 'plan', count: 1 }] }] };
        const bId = 'kb:development/content/b.md';
        const twoDocs = {
            ...docGraph,
            nodes: [...docGraph.nodes, { id: bId, kind: 'doc', kb: 'development', docId: 'content/b.md', title: 'B' }],
            links: [{ source: docId, target: bId, count: 1 }]
        };

        /** Opens the page at an address; the API returns one document when it filters, else two. */
        const open = (search: string) => {
            useAuth.mockReturnValue(session);
            window.history.replaceState(null, '', `/${search}`);
            const fetchMock = vi.fn<typeof fetch>().mockImplementation(url => String(url).includes('/documents?')
                ? Promise.resolve(okJson({ kb: 'dev', externalId: 'content/a.md', title: 'A', content: '[to B](b.md)' }))
                : serve(url, docKnowledgeBases, facets, String(url).includes('filter=') ? docGraph : twoDocs));
            Object.assign(globalThis, { fetch: fetchMock });
            renderer.tap = undefined;
            render(<App config={config()} />);
            return () => fetchMock.mock.calls.map(call => String(call[0])).filter(url => url.includes('/documents/graph'));
        };

        it('writes a change to both, and clearing the filters empties both', async () => {
            open('');
            await screen.findByText(/^Nodes: 2 of 2/);

            await pickFacet('type', 'spec');
            await userEvent.selectOptions(screen.getByLabelText('Knowledge base'), 'development');
            await screen.findByText(/^Nodes: 1 of 1/);
            expect(window.location.search).toBe('?kb=development&metadata.type=spec');
            expect(window.localStorage.getItem(SAVED)).toBe('kb=development&metadata.type=spec');

            await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
            await userEvent.selectOptions(screen.getByLabelText('Knowledge base'), '');
            await screen.findByText(/^Nodes: 2 of 2/);
            expect(window.location.search).toBe('');
            expect(window.localStorage.getItem(SAVED)).toBeNull();
        });

        it('opens a link with its filters, loading the graph once, and keeps the saved ones', async () => {
            window.localStorage.setItem(SAVED, 'metadata.type=plan');
            const graphCalls = open('?metadata.type=spec');

            expect(await screen.findByRole('button', { name: 'type: spec' })).toBeInTheDocument();
            expect(graphCalls()).toEqual([expect.stringContaining('filter=metadata.type%3Aspec')]);
            expect(window.localStorage.getItem(SAVED)).toBe('metadata.type=plan');
        });

        it('restores the saved filters into an address without any', async () => {
            window.localStorage.setItem(SAVED, 'metadata.type=plan&external=on');
            const graphCalls = open('');

            expect(await screen.findByRole('button', { name: 'type: plan' })).toBeInTheDocument();
            expect(graphCalls()).toEqual([expect.stringContaining('filter=metadata.type%3Aplan')]);
            expect(window.location.search).toBe('?metadata.type=plan&external=on');
        });

        it('ignores a knowledge base and a value that are not offered', async () => {
            const graphCalls = open('?kb=gone&metadata.type=gone');

            expect(await screen.findByText(/^Nodes: 2 of 2/)).toBeInTheDocument();
            expect(graphCalls()).toEqual([expect.not.stringContaining('filter=')]);
            expect(screen.getByLabelText('Knowledge base')).toHaveValue('');
            expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
        });

        it('previews links to documents outside the filters it was opened with', async () => {
            HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) { this.open = true; };
            HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) { this.open = false; };
            open('?metadata.type=spec');
            await screen.findByText(/^Nodes: 1 of 1/);
            await vi.waitFor(() => expect(renderer.tap).toBeDefined());
            act(() => renderer.tap!(docId));

            await userEvent.click(screen.getByRole('button', { name: 'Preview' }));

            expect(await screen.findByRole('button', { name: 'to B' })).toBeInTheDocument();
        });
    });

    describe('sign-in with an API key', () => {
        const STORAGE_KEY = 'knowledge-base-ui.api-key';
        const keyConfig = config({ auth: { type: 'local-api-key' } });
        /** Whatever the status banner says. It has no role, unlike the message of the form. */
        const BANNER = /^(Cannot reach Knowledge Base API|Knowledge Base API (is having problems|did not accept))/;

        /** The API of these tests accepts one key, until it is told to accept another one. */
        let acceptedKey = 'key-1';
        const sentKeys: (string | null)[] = [];
        const keyCheckingFetch = vi.fn<typeof fetch>();

        const signInWith = async (key: string): Promise<void> => {
            const field = await screen.findByLabelText('API key');
            await userEvent.clear(field);
            await userEvent.type(field, `${key}{Enter}`);
        };

        /** What the browser does when its network goes away or comes back. */
        const setOnline = (online: boolean): void => {
            vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(online);
            act(() => {
                window.dispatchEvent(new Event(online ? 'online' : 'offline'));
            });
        };

        beforeEach(async () => {
            const actual = await vi.importActual<typeof import('@radoslavirha/ui-auth')>('@radoslavirha/ui-auth');
            useAuth.mockImplementation(actual.useAuth);
            acceptedKey = 'key-1';
            sentKeys.length = 0;
            keyCheckingFetch.mockReset().mockImplementation((url, init) => {
                const authorization = new Headers(init?.headers).get('Authorization');
                sentKeys.push(authorization);
                return authorization === `Bearer ${acceptedKey}` ? answer(url) : Promise.resolve(new Response('{}', { status: 401 }));
            });
            Object.assign(globalThis, { fetch: keyCheckingFetch });
        });

        it('asks for a key first, and shows the graph and remembers the key once it is accepted', async () => {
            expect.assertions(5);
            render(<App config={keyConfig} />);
            expect(await screen.findByLabelText('API key')).toBeInTheDocument();
            expect(keyCheckingFetch).not.toHaveBeenCalled();

            await signInWith('key-1');

            expect(await screen.findByText(summary)).toBeInTheDocument();
            expect(screen.queryByLabelText('API key')).not.toBeInTheDocument();
            expect(window.localStorage.getItem(STORAGE_KEY)).toBe('key-1');
        });

        it.each([
            { name: 'the API does not know', respond: () => new Response('{}', { status: 401 }), message: 'This API key is not accepted.' },
            { name: 'without access', respond: () => new Response('{}', { status: 403 }), message: 'This API key is valid, but it has no access to the knowledge bases.' },
            { name: 'when the page of the UI answers for the API', respond: () => new Response('<!doctype html>'), message: 'The Knowledge Base API cannot be reached, so the key could not be checked.' }
        ])('says why it does not take a key $name, and keeps it in the field only', async ({ respond, message }) => {
            expect.assertions(4);
            keyCheckingFetch.mockImplementation(() => Promise.resolve(respond()));
            render(<App config={keyConfig} />);

            await signInWith('key-2');

            expect(await screen.findByText(message)).toBeInTheDocument();
            expect(screen.getByLabelText('API key')).toHaveValue('key-2');
            expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
            // The form has said it; the banner speaks of a session, and there is none.
            expect(screen.queryByText(BANNER)).not.toBeInTheDocument();
        });

        it('does not ask with a remembered key', async () => {
            expect.assertions(2);
            window.localStorage.setItem(STORAGE_KEY, 'key-1');

            render(<App config={keyConfig} />);

            expect(await screen.findByText(summary)).toBeInTheDocument();
            expect(new Set(sentKeys)).toEqual(new Set(['Bearer key-1']));
        });

        it('returns to the form when the API stops accepting the key, and polls nothing there', async () => {
            expect.assertions(6);
            vi.useFakeTimers({ shouldAdvanceTime: true });
            window.localStorage.setItem(STORAGE_KEY, 'key-1');
            acceptedKey = 'key-2';

            render(<App config={keyConfig} />);

            expect(await screen.findByText('Your API key is no longer accepted.')).toBeInTheDocument();
            expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
            expect(screen.queryByText(/did not accept your session/)).not.toBeInTheDocument();

            const requests = keyCheckingFetch.mock.calls.length;
            await act(async () => { await vi.advanceTimersByTimeAsync(120_000); });
            expect(keyCheckingFetch.mock.calls).toHaveLength(requests);

            await signInWith('key-2');
            expect(await screen.findByText(summary)).toBeInTheDocument();
            expect(screen.queryByText(/did not accept your session/)).not.toBeInTheDocument();
        });

        it('keeps the key when the API has a problem', async () => {
            expect.assertions(2);
            window.localStorage.setItem(STORAGE_KEY, 'key-1');
            keyCheckingFetch.mockImplementation(() => Promise.resolve(new Response('boom', { status: 503 })));

            render(<App config={keyConfig} />);

            expect(await screen.findByText(/having problems — retrying/)).toBeInTheDocument();
            expect(window.localStorage.getItem(STORAGE_KEY)).toBe('key-1');
        });

        it('returns to the form when the key is refused only once the API is back', async () => {
            expect.assertions(1);
            vi.useFakeTimers({ shouldAdvanceTime: true });
            window.localStorage.setItem(STORAGE_KEY, 'key-1');
            keyCheckingFetch.mockImplementation(() => Promise.resolve(new Response('boom', { status: 503 })));
            render(<App config={keyConfig} />);
            await screen.findByText(/having problems — retrying/);

            keyCheckingFetch.mockImplementation(() => Promise.resolve(new Response('{}', { status: 401 })));
            await act(async () => { await vi.advanceTimersByTimeAsync(10_000); });

            expect(screen.getByText('Your API key is no longer accepted.')).toBeInTheDocument();
        });

        it('forgets the key on Log out, with no reason on the form', async () => {
            expect.assertions(3);
            window.localStorage.setItem(STORAGE_KEY, 'key-1');
            render(<App config={keyConfig} />);
            await screen.findByText(summary);

            await userEvent.click(screen.getByRole('button', { name: 'Log out' }));

            expect(await screen.findByLabelText('API key')).toBeInTheDocument();
            expect(screen.queryByRole('alert')).not.toBeInTheDocument();
            expect(window.localStorage.getItem(STORAGE_KEY)).toBeNull();
        });

        it('says nothing about an answer that arrives after Log out', async () => {
            expect.assertions(1);
            window.localStorage.setItem(STORAGE_KEY, 'key-1');
            const waiting: ((response: Response) => void)[] = [];
            keyCheckingFetch.mockImplementation(() => new Promise(resolve => {
                waiting.push(resolve);
            }));
            render(<App config={keyConfig} />);
            await vi.waitFor(() => {
                if (waiting.length === 0) throw new Error('The page has not asked the API yet');
            });
            await userEvent.click(screen.getByRole('button', { name: 'Log out' }));
            await screen.findByLabelText('API key');

            await act(async () => {
                waiting.forEach(resolve => resolve(new Response('boom', { status: 503 })));
                await Promise.resolve();
            });

            expect(screen.queryByText(/having problems/)).not.toBeInTheDocument();
        });

        it('says that the browser is offline on the form too, and polls nothing', async () => {
            expect.assertions(3);
            vi.useFakeTimers({ shouldAdvanceTime: true });
            render(<App config={keyConfig} />);
            await screen.findByLabelText('API key');

            setOnline(false);
            await act(async () => { await vi.advanceTimersByTimeAsync(120_000); });
            expect(screen.getByText('Cannot reach Knowledge Base API.')).toBeInTheDocument();
            expect(keyCheckingFetch).not.toHaveBeenCalled();

            setOnline(true);
            expect(screen.queryByText('Cannot reach Knowledge Base API.')).not.toBeInTheDocument();
        });

        it.each([
            { name: 'had problems', respond: () => Promise.resolve(new Response('boom', { status: 503 })) },
            { name: 'could not be reached', respond: () => Promise.reject(new TypeError('Failed to fetch')) }
        ])('goes on saying that the browser is offline after Log out, and then drops that the API $name', async ({ respond }) => {
            expect.assertions(2);
            window.localStorage.setItem(STORAGE_KEY, 'key-1');
            keyCheckingFetch.mockImplementation(respond);
            render(<App config={keyConfig} />);
            await screen.findByText(BANNER);
            setOnline(false);

            await userEvent.click(screen.getByRole('button', { name: 'Log out' }));
            await screen.findByLabelText('API key');
            expect(screen.getByText('Cannot reach Knowledge Base API.')).toBeInTheDocument();

            setOnline(true);
            expect(screen.queryByText(BANNER)).not.toBeInTheDocument();
        });

        it('drops on Log out what an API that answers without a network said', async () => {
            expect.assertions(1);
            window.localStorage.setItem(STORAGE_KEY, 'key-1');
            keyCheckingFetch.mockImplementation(() => Promise.resolve(new Response('boom', { status: 503 })));
            vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false);
            render(<App config={keyConfig} />);
            await screen.findByText(/having problems — retrying/);

            await userEvent.click(screen.getByRole('button', { name: 'Log out' }));
            await screen.findByLabelText('API key');

            expect(screen.queryByText(BANNER)).not.toBeInTheDocument();
        });
    });
});
