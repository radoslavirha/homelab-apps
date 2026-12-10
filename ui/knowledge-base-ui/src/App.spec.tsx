import { describe, expect, it, vi, afterEach } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { App } from './App.js';
import type { RuntimeConfig } from './runtime/RuntimeConfig.js';

/** The OIDC provider would call the IdP on mount, so the hook and the provider are faked. */
const { useAuth } = vi.hoisted(() => ({ useAuth: vi.fn() }));
vi.mock('@radoslavirha/ui-auth', async importOriginal => ({
    ...(await importOriginal<typeof import('@radoslavirha/ui-auth')>()),
    useAuth,
    AuthProvider: ({ children }: { children: ReactNode }) => children
}));

/** jsdom has no canvas for Cytoscape; the page is tested without drawing. */
vi.mock('./graph/CytoscapeRenderer.js', () => ({
    CytoscapeRenderer: class {
        public mount(): void {}
        public onNodeTap(): void {}
        public render(): void {}
        public select(): void {}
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

const answer = (url: string | URL | Request): Promise<Response> =>
    Promise.resolve(okJson(String(url).endsWith('/knowledge-bases') ? { knowledgeBases: [] } : graph));

const mockFetch = () => {
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(answer);
    Object.assign(globalThis, { fetch: fetchMock });
    return fetchMock;
};

const summary = 'Nodes: 1 of 1, links: 0 of 0';

afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    window.history.replaceState(null, '', '/');
});

describe('<App />', () => {
    it('loads the graph with no sign-in and no token when unauthenticated', async () => {
        expect.assertions(4);
        useAuth.mockReturnValue({ ...session, state: 'unauthenticated', username: undefined, getAccessToken: () => undefined });
        const fetchMock = mockFetch();

        render(<App config={config()} />);

        expect(await screen.findByText(summary)).toBeInTheDocument();
        expect(fetchMock.mock.calls.map(call => call[0])).toEqual([
            'https://api.server.home/kb/knowledge-bases',
            'https://api.server.home/kb/documents/graph?include=metadata'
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
});
