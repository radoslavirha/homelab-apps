import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UiProvider } from '@radoslavirha/react-ui-kit';
import { App } from './App.js';
import type { RuntimeConfig } from './runtime/RuntimeConfig.js';

const config: RuntimeConfig = {
    apiBaseURL: 'https://api.server.home/qr',
    basePath: '/',
    auth: {
        issuer: 'https://auth.example.test/application/o/qr/',
        clientId: 'qr',
        scope: 'openid profile email roles',
        redirectUri: 'http://localhost:3000/callback',
        postLogoutRedirectUri: 'http://localhost:3000/'
    }
};

afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    window.sessionStorage.clear();
    window.history.replaceState(null, '', '/');
});

// The real AuthProvider and OIDC client, which App.spec.tsx replaces.
describe('<App /> with the real sign-in', () => {
    it('offers Sign in when the user leaves a failed callback through the header link', async () => {
        vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
        window.sessionStorage.setItem('auth.sso-attempted', '1');
        window.history.replaceState(null, '', '/callback?code=abc&state=stale');
        render(<UiProvider env="test"><App config={config} /></UiProvider>);
        await screen.findByText(/could not be completed/i);

        await userEvent.click(screen.getByRole('link', { name: 'QR Manager' }));

        expect(await screen.findByRole('button', { name: 'Sign in' })).toBeInTheDocument();
    });
});
