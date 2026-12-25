import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Anchor, Text } from '@mantine/core';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell, ApiStatusBanner } from '@radoslavirha/ui-kit';
import { useApiStatus } from '@radoslavirha/ui-runtime';
import type { RequestOutcome } from '@radoslavirha/ui-runtime';
import { AuthProvider, createAuthClient, LocalApiKeyAuthClient, useAuth } from '@radoslavirha/ui-auth';
import type { AuthClient } from '@radoslavirha/ui-auth';
import { GraphPage } from './pages/GraphPage.js';
import { CallbackPage } from './pages/CallbackPage.js';
import { SignInPage } from './pages/SignInPage.js';
import { ApiKeySignInPage } from './pages/ApiKeySignInPage.js';
import { KnowledgeBaseApiClient } from './api/KnowledgeBaseApiClient.js';
import { RuntimeConfigProvider } from './runtime/RuntimeConfigContext.js';
import { ApiStatusProvider } from './runtime/ApiStatusContext.js';
import type { RuntimeConfig } from './runtime/RuntimeConfig.js';

interface Props {
    config: RuntimeConfig;
}

/**
 * Nothing of the application renders until the user is known to be signed in, or the config says
 * there is no sign-in (`unauthenticated`).
 *
 * `loading` is not merely "waiting": the provider may be about to navigate the
 * page to the IdP to pick up an existing SSO session. Rendering the app, or the
 * sign-in page, during that window would flash the wrong thing every time.
 */
const Protected = ({ client, children }: { client: AuthClient; children: ReactNode }) => {
    const { state } = useAuth();

    if (state === 'loading') {
        return <Text role="status" ta="center" py="xl">Loading…</Text>;
    }

    if (state === 'anonymous') {
        return client instanceof LocalApiKeyAuthClient ? <ApiKeySignInPage client={client} /> : <SignInPage />;
    }

    return <>{children}</>;
};

/**
 * How the app rates its API, for the banner and for a page that waits to load again.
 *
 * Signed out, the app knows nothing about the API: what the last session found is dropped, an answer
 * still on its way is ignored, and nothing is asked. The banner then only says that the browser is offline.
 */
const useSessionApiStatus = (apiBaseURL: string) => {
    const { state, getAccessToken, refuseAccessToken } = useAuth();
    const signedOut = state === 'anonymous';
    // The banner says "retrying" while the API is degraded, so something must
    // actually retry. The probe is an authenticated read: an anonymous one
    // would answer 401 and never read as recovered.
    const { status, report } = useApiStatus({
        recoveryProbe: {
            probe: async () => {
                if (signedOut) {
                    return false;
                }
                try {
                    await new KnowledgeBaseApiClient(apiBaseURL, {
                        getAccessToken,
                        onTokenRefused: refuseAccessToken
                    }).getKnowledgeBases();
                    return true;
                } catch {
                    return false;
                }
            }
        }
    });

    const signedOutRef = useRef(signedOut);
    signedOutRef.current = signedOut;
    const reportOutcome = useCallback((outcome: RequestOutcome) => {
        if (!signedOutRef.current) {
            report(outcome);
        }
    }, [report]);
    useEffect(() => {
        if (!signedOut) {
            return;
        }
        const dropStatus = () => report({ kind: 'success' });
        if (window.navigator.onLine || status !== 'unreachable') {
            dropStatus();
            return;
        }
        // The status says that the browser is offline, and stays until it is back. The one before it goes then too.
        window.addEventListener('online', dropStatus);
        return () => window.removeEventListener('online', dropStatus);
    }, [signedOut, status, report]);

    // Tell the pages when the API comes back, so one whose load failed can retry.
    const [recoveryCount, setRecoveryCount] = useState(0);
    const prevStatus = useRef(status);
    useEffect(() => {
        if (prevStatus.current !== 'ok' && status === 'ok') {
            setRecoveryCount(c => c + 1);
        }
        prevStatus.current = status;
    }, [status]);

    return { status, report: reportOutcome, recoveryCount };
};

/**
 * The page frame and its routes, inside `AuthProvider` because the menu of the header shows who is signed in.
 *
 * "Log out" really logs out: the provider's invalidation flow ends the IdP session, so this signs the user out of every
 * app behind it rather than leaving a session that silently signs them back in.
 */
const AppContent = ({ config, client }: { config: RuntimeConfig; client: AuthClient }) => {
    const { state, username, logout } = useAuth();
    const { status, report, recoveryCount } = useSessionApiStatus(config.apiBaseURL);

    return (
        <ApiStatusProvider report={report} recoveryCount={recoveryCount}>
            <AppShell
                layout="fill"
                headerLeft={
                    <Anchor component={Link} to="/" c="bright" fw={700} underline="never">Knowledge Base</Anchor>
                }
                session={state === 'authenticated' ? { userName: username, onLogout: () => void logout() } : undefined}
            >
                <ApiStatusBanner status={status} serviceName="Knowledge Base API" />
                <Routes>
                    {/*
                      /callback is outside the gate on purpose: it is how a user
                      BECOMES authenticated, so gating it would deadlock the login.
                    */}
                    <Route path="/callback" element={<CallbackPage client={client} />} />
                    <Route
                        path="*"
                        element={
                            <Protected client={client}>
                                <Routes>
                                    <Route path="/" element={<GraphPage />} />
                                    <Route path="*" element={<Navigate to="/" replace />} />
                                </Routes>
                            </Protected>
                        }
                    />
                </Routes>
            </AppShell>
        </ApiStatusProvider>
    );
};

export const App = ({ config }: Props) => {
    const { auth, apiBaseURL } = config;
    // An API key is tried with a request only this app knows, so its client is built here.
    const authClient = useMemo<AuthClient>(() => auth.type === 'local-api-key'
        ? new LocalApiKeyAuthClient({
            storageKey: 'knowledge-base-ui.api-key',
            verify: key => new KnowledgeBaseApiClient(apiBaseURL, { getAccessToken: () => key }).checkAccess()
        })
        : createAuthClient(auth), [auth, apiBaseURL]);

    return (
        <RuntimeConfigProvider value={config}>
            {/* No transitions: the filters live in the address, and a click must see the one before it. */}
            <BrowserRouter basename={config.basePath} useTransitions={false}>
                <AuthProvider client={authClient}>
                    <AppContent config={config} client={authClient} />
                </AuthProvider>
            </BrowserRouter>
        </RuntimeConfigProvider>
    );
};
