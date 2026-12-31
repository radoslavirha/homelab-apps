import { describe, expect, it, vi, afterEach, beforeEach } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UiProvider } from '@radoslavirha/react-ui-kit';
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
vi.mock('@radoslavirha/react-auth', async importOriginal => ({
    ...(await importOriginal<typeof import('@radoslavirha/react-auth')>()),
    useAuth,
    AuthProvider: ({ children }: { children: ReactNode }) => children
}));

const auth = {
    issuer: 'https://auth.example.com/application/o/qr-manager-server1-sandbox/',
    clientId: 'qr-manager-server1-sandbox',
    scope: 'openid profile email roles',
    redirectUri: 'https://apps.sandbox.server1.homelab.example.com/qr-manager/callback',
    postLogoutRedirectUri: 'https://apps.sandbox.server1.homelab.example.com/qr-manager/'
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

const renderApp = (runtimeConfig = config()) =>
    render(<UiProvider env="test"><App config={runtimeConfig} /></UiProvider>);

const openSettings = () => userEvent.click(screen.getByRole('button', { name: 'Settings' }));

beforeEach(() => {
    useAuth.mockReturnValue(authenticated as unknown as ReturnType<typeof useAuth>);
});

afterEach(() => {
    vi.restoreAllMocks();
    window.history.replaceState(null, '', '/');
});

describe('<App />', () => {
    it('renders the list page and shows fetched QR codes', async () => {
        const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ items: [sample] }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
        }));
        Object.assign(globalThis, { fetch: fetchMock });

        window.history.replaceState(null, '', '/admin');
        renderApp();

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

        renderApp();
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
        renderApp(config({ basePath: '/qr-manager' }));
        await waitFor(() => expect(screen.getByRole('heading', { name: 'QR codes' })).toBeInTheDocument());
    });

    it('shows the banner when the API cannot be reached', async () => {
        Object.assign(globalThis, { fetch: vi.fn().mockRejectedValue(new TypeError('Failed to fetch')) });

        window.history.replaceState(null, '', '/admin');
        renderApp();

        await waitFor(() => expect(screen.getByText('Cannot reach QR Manager API.')).toBeInTheDocument());
    });

    it('shows the banner when the API returns a server error', async () => {
        Object.assign(globalThis, { fetch: vi.fn().mockResolvedValue(new Response('boom', { status: 503 })) });

        window.history.replaceState(null, '', '/admin');
        renderApp();

        await waitFor(() =>
            expect(screen.getByText(/QR Manager API is having problems/)).toBeInTheDocument());
    });

    it('asks the API again by itself while the server-error banner is shown', async () => {
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const fetchMock = vi.fn()
            .mockResolvedValueOnce(new Response('boom', { status: 503 }))
            .mockResolvedValue(new Response(JSON.stringify({ items: [sample] }), {
                status: 200,
                headers: { 'Content-Type': 'application/json' }
            }));
        Object.assign(globalThis, { fetch: fetchMock });

        window.history.replaceState(null, '', '/admin');
        renderApp();

        await waitFor(() => expect(screen.getByText(/having problems/)).toBeInTheDocument());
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
        renderApp();

        await waitFor(() => expect(screen.getByText(/having problems/)).toBeInTheDocument());

        await act(async () => { await vi.advanceTimersByTimeAsync(120_000); });
        vi.useRealTimers();

        expect(screen.queryByText(/having problems/)).not.toBeInTheDocument();
        await waitFor(() => expect(screen.getByText('Shelf 1')).toBeInTheDocument());
    });

    it('tells a user without the permission so, and not to sign in again', async () => {
        Object.assign(globalThis, { fetch: vi.fn().mockResolvedValue(new Response('forbidden', { status: 403 })) });

        window.history.replaceState(null, '', '/admin');
        renderApp();

        expect(await screen.findByText(/your account does not have the permission/)).toBeInTheDocument();
        expect(screen.queryByText(/sign in again/)).not.toBeInTheDocument();
    });

    it('shows no banner for a 4xx — the API answered, the request was wrong', async () => {
        Object.assign(globalThis, {
            fetch: vi.fn().mockResolvedValue(new Response('bad filter', { status: 422 }))
        });

        window.history.replaceState(null, '', '/admin');
        renderApp();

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
        renderApp();

        expect(await screen.findByRole('heading', { name: 'QR codes' })).toBeInTheDocument();
        await openSettings();
        expect(screen.getByText('radoslav')).toBeInTheDocument();
        await userEvent.click(screen.getByRole('menuitem', { name: 'Log out' }));
        expect(authenticated.logout).toHaveBeenCalledOnce();
    });

    describe('when the sign-in service cannot be reached', () => {
        const unreachable = () => Promise.reject(new TypeError('Failed to fetch'));

        it('says that Sign in failed', async () => {
            useAuth.mockReturnValue({ ...authenticated, state: 'anonymous', username: undefined, login: unreachable } as never);
            okFetch();
            window.history.replaceState(null, '', '/admin');
            renderApp();

            await userEvent.click(await screen.findByRole('button', { name: 'Sign in' }));

            expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach the sign-in service. Try again.');
        });

        it('says that Log out failed', async () => {
            useAuth.mockReturnValue({ ...authenticated, logout: unreachable } as never);
            okFetch();
            window.history.replaceState(null, '', '/admin');
            renderApp();
            await screen.findByRole('heading', { name: 'QR codes' });

            await openSettings();
            await userEvent.click(screen.getByRole('menuitem', { name: 'Log out' }));

            expect(await screen.findByRole('alert')).toHaveTextContent('You may still be signed in.');
        });
    });

    it('redirects an unknown route to the list instead of a blank page', async () => {
        expect.assertions(1);
        okFetch();
        window.history.replaceState(null, '', '/qr-codes');
        renderApp();

        expect(await screen.findByRole('heading', { name: 'QR codes' })).toBeInTheDocument();
    });

    it('shows an anonymous visitor the sign-in page and NONE of the app', async () => {
        useAuth.mockReturnValue({ ...authenticated, state: 'anonymous', username: undefined } as never);
        okFetch();
        window.history.replaceState(null, '', '/admin');
        renderApp();

        expect(await screen.findByRole('button', { name: /sign in/i })).toBeInTheDocument();
        // The admin UI must not be reachable, and neither must its navigation.
        expect(screen.queryByRole('heading', { name: 'QR codes' })).not.toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'List' })).not.toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'New' })).not.toBeInTheDocument();
        await openSettings();
        expect(screen.getByRole('menuitemradio', { name: 'Dark' })).toBeInTheDocument();
        expect(screen.queryByRole('menuitem', { name: 'Log out' })).not.toBeInTheDocument();
    });

    it('drops the banner and asks the API nothing once the user is signed out', async () => {
        expect.assertions(3);
        vi.useFakeTimers({ shouldAdvanceTime: true });
        const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(new Response('boom', { status: 503 })));
        Object.assign(globalThis, { fetch: fetchMock });
        window.history.replaceState(null, '', '/admin');
        const runtimeConfig = config();
        const { rerender } = renderApp(runtimeConfig);
        expect(await screen.findByText(/having problems/)).toBeInTheDocument();

        useAuth.mockReturnValue({ ...authenticated, state: 'anonymous', username: undefined } as never);
        rerender(<UiProvider env="test"><App config={runtimeConfig} /></UiProvider>);
        const requests = fetchMock.mock.calls.length;
        await act(async () => { await vi.advanceTimersByTimeAsync(120_000); });
        vi.useRealTimers();

        expect(screen.queryByText(/having problems/)).not.toBeInTheDocument();
        expect(fetchMock.mock.calls).toHaveLength(requests);
    });

    it('renders neither the app nor the sign-in page while the answer is unknown', () => {
        // `loading` may mean "about to navigate to the IdP for SSO". Showing the
        // sign-in page here would flash it in front of a user who is signed in.
        useAuth.mockReturnValue({ ...authenticated, state: 'loading', username: undefined } as never);
        okFetch();
        window.history.replaceState(null, '', '/admin');
        renderApp();

        expect(screen.queryByRole('button', { name: /sign in/i })).not.toBeInTheDocument();
        expect(screen.queryByRole('heading', { name: 'QR codes' })).not.toBeInTheDocument();
    });
});
