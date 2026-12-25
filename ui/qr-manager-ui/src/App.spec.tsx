import { describe, expect, it, vi, afterEach, beforeEach } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { App } from './App.js';
import type { QrCode } from './api/types.js';
import type { RuntimeConfig } from './runtime/RuntimeConfig.js';

/**
 * AuthProvider calls the IdP on mount. Left real, every test in this file would
 * make a network attempt and pass only through the catch path, several seconds
 * later. The identity control is what is under test here, so the hook is what
 * gets faked.
 */
const authenticated = {
    state: 'authenticated',
    username: 'radoslav',
    roles: ['qr-manager.admin'],
    login: vi.fn(),
    logout: vi.fn(),
    getAccessToken: () => 'token-abc'
};

// The app is gated, so every test that exercises a page needs a signed-in user.
// The anonymous and loading cases get their own describe at the bottom.
const { useAuth } = vi.hoisted(() => ({ useAuth: vi.fn() }));
vi.mock('@radoslavirha/ui-auth', async importOriginal => ({
    ...(await importOriginal<typeof import('@radoslavirha/ui-auth')>()),
    useAuth,
    AuthProvider: ({ children }: { children: ReactNode }) => children
}));

const auth = {
    issuer: 'https://auth.irha.cz/application/o/qr-manager-server1-sandbox/',
    clientId: 'qr-manager-server1-sandbox',
    scope: 'openid profile email roles',
    redirectUri: 'https://apps.sandbox.server1.homelab.irha.cz/qr-manager/callback',
    postLogoutRedirectUri: 'https://apps.sandbox.server1.homelab.irha.cz/qr-manager/'
};

const sample: QrCode = {
    id: 'id1',
    slug: 'x7k2',
    targetURL: 'https://iot-ui.home/devices/shelf-1',
    label: 'Shelf 1',
    type: 'iot-device',
    active: true,
    qrURL: 'https://qr.home/x7k2',
    createdAt: '2026-04-01T00:00:00.000Z',
    updatedAt: '2026-04-01T00:00:00.000Z'
};

const config = (overrides: Partial<RuntimeConfig> = {}): RuntimeConfig => ({
    apiBaseURL: 'https://api.server.home/qr',
    basePath: '/',
    auth,
    ...overrides
});

beforeEach(() => {
    useAuth.mockReturnValue(authenticated as unknown as ReturnType<typeof useAuth>);
});

afterEach(() => {
    vi.restoreAllMocks();
    window.history.replaceState(null, '', '/');
});

describe('<App />', () => {
    describe('when the sign-in service cannot be reached', () => {
        const unreachable = () => Promise.reject(new TypeError('Failed to fetch'));

        it('tells the user that Sign in failed', async () => {
            const login = vi.fn(unreachable);
            useAuth.mockReturnValue({ ...authenticated, state: 'anonymous', username: undefined, login });
            Object.assign(globalThis, { fetch: vi.fn().mockImplementation(() => Promise.resolve(new Response('{"items":[]}', { status: 200, headers: { 'Content-Type': 'application/json' } }))) });
            window.history.replaceState(null, '', '/admin');
            render(<App config={config()} />);

            await userEvent.click(await screen.findByRole('button', { name: /sign in/i }));

            expect(login).toHaveBeenCalled();
            expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach the sign-in service');
        });

        it('tells the user that Log out failed', async () => {
            const logout = vi.fn(unreachable);
            useAuth.mockReturnValue({ ...authenticated, logout });
            Object.assign(globalThis, { fetch: vi.fn().mockImplementation(() => Promise.resolve(new Response('{"items":[]}', { status: 200, headers: { 'Content-Type': 'application/json' } }))) });
            window.history.replaceState(null, '', '/admin');
            render(<App config={config()} />);

            await userEvent.click(await screen.findByRole('button', { name: /log out/i }));

            expect(logout).toHaveBeenCalled();
            expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach the sign-in service');
        });

        it('keeps saying that Log out failed after the local user is gone', async () => {
            // The real sign-out drops the local user before it builds the redirect.
            const logout = vi.fn(() => {
                useAuth.mockReturnValue({ ...authenticated, state: 'anonymous', username: undefined });
                return unreachable();
            });
            useAuth.mockReturnValue({ ...authenticated, logout });
            Object.assign(globalThis, { fetch: vi.fn().mockImplementation(() => Promise.resolve(new Response('{"items":[]}', { status: 200, headers: { 'Content-Type': 'application/json' } }))) });
            window.history.replaceState(null, '', '/admin');
            render(<App config={config()} />);

            await userEvent.click(await screen.findByRole('button', { name: /log out/i }));

            expect(await screen.findByRole('alert')).toHaveTextContent('You may still be signed in');
            expect(screen.queryByRole('button', { name: /log out/i })).not.toBeInTheDocument();
        });
    });

    it('renders the list page and shows fetched QR codes', async () => {
        const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ items: [sample] }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
        }));
        Object.assign(globalThis, { fetch: fetchMock });

        window.history.replaceState(null, '', '/admin');
        render(<App config={config()} />);

        await waitFor(() => expect(screen.getByText('Shelf 1')).toBeInTheDocument());
        // Asserted through the real App wiring rather than the client alone:
        // this is what proves the token reaches fetch once the providers,
        // useQrCodesClient and the page are all in the path.
        const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
        expect(url).toBe('https://api.server.home/qr/qr-codes');
        expect(new Headers(init.headers).get('Authorization')).toBe('Bearer token-abc');
        expect(screen.getByRole('link', { name: 'List' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'New' })).toBeInTheDocument();
    });

    it('redirects "/" to "/admin"', async () => {
        const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ items: [] }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
        }));
        Object.assign(globalThis, { fetch: fetchMock });

        render(<App config={config()} />);
        await waitFor(() => expect(screen.getByRole('heading', { name: 'QR codes' })).toBeInTheDocument());
        expect(window.location.pathname).toBe('/admin');
    });

    it('honours basePath for BrowserRouter when sub-path mounted', async () => {
        const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ items: [] }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
        }));
        Object.assign(globalThis, { fetch: fetchMock });

        window.history.replaceState(null, '', '/qr-manager/admin');
        render(<App config={config({ basePath: '/qr-manager' })} />);
        await waitFor(() => expect(screen.getByRole('heading', { name: 'QR codes' })).toBeInTheDocument());
    });

    it('shows the banner when the API cannot be reached', async () => {
        Object.assign(globalThis, { fetch: vi.fn().mockRejectedValue(new TypeError('Failed to fetch')) });

        window.history.replaceState(null, '', '/admin');
        render(<App config={config()} />);

        await waitFor(() => expect(screen.getByText('Cannot reach QR Manager API.')).toBeInTheDocument());
    });

    it('shows the banner when the API returns a server error', async () => {
        Object.assign(globalThis, { fetch: vi.fn().mockResolvedValue(new Response('boom', { status: 503 })) });

        window.history.replaceState(null, '', '/admin');
        render(<App config={config()} />);

        await waitFor(() =>
            expect(screen.getByText(/QR Manager API is having problems/)).toBeInTheDocument());
    });

    it('actually retries when the server-error banner says "retrying"', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const fetchMock = vi.fn()
            .mockResolvedValueOnce(new Response('boom', { status: 503 }))
            .mockResolvedValue(new Response(JSON.stringify({ items: [sample] }), {
                status: 200,
                headers: { 'Content-Type': 'application/json' }
            }));
        Object.assign(globalThis, { fetch: fetchMock });

        window.history.replaceState(null, '', '/admin');
        render(<App config={config()} />);

        await waitFor(() => expect(screen.getByText(/having problems — retrying/)).toBeInTheDocument());
        const callsAtBanner = fetchMock.mock.calls.length;

        // The retry re-renders App, so the timers advance inside act().
        await act(async () => { await vi.advanceTimersByTimeAsync(120_000); });
        vi.useRealTimers();

        expect(fetchMock.mock.calls.length).toBeGreaterThan(callsAtBanner);
    });

    it('reloads the list page once the recovery probe clears the banner', async () => {
        expect.assertions(3);
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const fetchMock = vi.fn()
            .mockResolvedValueOnce(new Response('boom', { status: 503 }))
            .mockImplementation(async () => new Response(JSON.stringify({ items: [sample] }), {
                status: 200,
                headers: { 'Content-Type': 'application/json' }
            }));
        Object.assign(globalThis, { fetch: fetchMock });

        window.history.replaceState(null, '', '/admin');
        render(<App config={config()} />);

        await waitFor(() => expect(screen.getByText(/having problems — retrying/)).toBeInTheDocument());

        await act(async () => { await vi.advanceTimersByTimeAsync(120_000); });
        vi.useRealTimers();

        expect(screen.queryByText(/having problems/)).not.toBeInTheDocument();
        await waitFor(() => expect(screen.getByText('Shelf 1')).toBeInTheDocument());
    });

    it('shows no banner for a 4xx — the API answered, the request was wrong', async () => {
        Object.assign(globalThis, {
            fetch: vi.fn().mockResolvedValue(new Response('bad filter', { status: 422 }))
        });

        window.history.replaceState(null, '', '/admin');
        render(<App config={config()} />);

        // The page still renders its own error; only the global banner stays away.
        await waitFor(() => expect(screen.getByRole('alert')).toBeInTheDocument());
        expect(screen.queryByText(/Cannot reach|having problems/)).not.toBeInTheDocument();
    });
});

describe('the gate', () => {
    const okFetch = () => Object.assign(globalThis, {
        fetch: vi.fn().mockResolvedValue(new Response(JSON.stringify({ items: [] }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
        }))
    });

    it('shows the app and the identity controls to a signed-in user', async () => {
        okFetch();
        window.history.replaceState(null, '', '/admin');
        render(<App config={config()} />);

        expect(await screen.findByRole('heading', { name: 'QR codes' })).toBeInTheDocument();
        expect(screen.getByText('radoslav')).toBeInTheDocument();
        // One logout control, not two: it ends the SSO session outright.
        expect(screen.getByRole('button', { name: /log out/i })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /everywhere/i })).not.toBeInTheDocument();
    });

    it('redirects an unknown route to the list instead of a blank page', async () => {
        expect.assertions(1);
        okFetch();
        window.history.replaceState(null, '', '/qr-codes');
        render(<App config={config()} />);

        expect(await screen.findByRole('heading', { name: 'QR codes' })).toBeInTheDocument();
    });

    it('shows an anonymous visitor the sign-in page and NONE of the app', async () => {
        useAuth.mockReturnValue({ ...authenticated, state: 'anonymous', username: undefined } as never);
        okFetch();
        window.history.replaceState(null, '', '/admin');
        render(<App config={config()} />);

        expect(await screen.findByRole('button', { name: /sign in/i })).toBeInTheDocument();
        // The admin UI must not be reachable, and neither must its navigation.
        expect(screen.queryByRole('heading', { name: 'QR codes' })).not.toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'List' })).not.toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'New' })).not.toBeInTheDocument();
    });

    it('renders neither the app nor the sign-in page while the answer is unknown', () => {
        // `loading` may mean "about to navigate to the IdP for SSO". Showing the
        // sign-in page here would flash it in front of a user who is signed in.
        useAuth.mockReturnValue({ ...authenticated, state: 'loading', username: undefined } as never);
        okFetch();
        window.history.replaceState(null, '', '/admin');
        render(<App config={config()} />);

        expect(screen.queryByRole('button', { name: /sign in/i })).not.toBeInTheDocument();
        expect(screen.queryByRole('heading', { name: 'QR codes' })).not.toBeInTheDocument();
    });
});
