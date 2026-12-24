import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell, ApiStatusBanner } from '@radoslavirha/ui-kit';
import { useApiStatus } from '@radoslavirha/ui-runtime';
import { AuthProvider, createAuthClient, useAuth } from '@radoslavirha/ui-auth';
import { GraphPage } from './pages/GraphPage.js';
import { CallbackPage } from './pages/CallbackPage.js';
import { SignInPage } from './pages/SignInPage.js';
import { KnowledgeBaseApiClient } from './api/KnowledgeBaseApiClient.js';
import { RuntimeConfigProvider } from './runtime/RuntimeConfigContext.js';
import { ApiStatusProvider } from './runtime/ApiStatusContext.js';
import type { RuntimeConfig } from './runtime/RuntimeConfig.js';

interface Props {
    config: RuntimeConfig;
}

const AuthControls = () => {
    const { username, logout } = useAuth();

    // Only rendered once HeaderNav has seen a signed-in user.
    return (
        <>
            <span className="app-nav-link">{username}</span>
            {/*
              One button, and it really logs you out: the provider's invalidation
              flow ends the IdP session, so this signs you out of every app behind
              it rather than leaving a session that silently signs you back in.
            */}
            <button className="btn btn--ghost btn--sm" onClick={() => void logout()}>Log out</button>
        </>
    );
};

/**
 * Nothing of the application renders until the user is known to be signed in, or the config says
 * there is no sign-in (`unauthenticated`).
 *
 * `loading` is not merely "waiting": the provider may be about to navigate the
 * page to the IdP to pick up an existing SSO session. Rendering the app, or the
 * sign-in page, during that window would flash the wrong thing every time.
 */
const Protected = ({ children }: { children: ReactNode }) => {
    const { state } = useAuth();

    if (state === 'loading') {
        return <p className="app-loading">Loading…</p>;
    }

    if (state === 'anonymous') {
        return <SignInPage />;
    }

    return <>{children}</>;
};

/** The identity control; the unauthenticated mode has no identity, so nothing shows. */
const HeaderNav = () => {
    const { state } = useAuth();

    if (state !== 'authenticated') {
        return null;
    }

    return (
        <nav className="app-nav">
            <AuthControls />
        </nav>
    );
};

/**
 * `App` sits above `AuthProvider`, but the recovery probe needs the bearer
 * token. This hands the provider's getter up through a ref; it renders nothing.
 */
const TokenBridge = ({ target }: { target: { current: () => string | undefined } }) => {
    const { getAccessToken } = useAuth();

    useEffect(() => {
        target.current = getAccessToken;
    }, [target, getAccessToken]);

    return null;
};

export const App = ({ config }: Props) => {
    const tokenRef = useRef<() => string | undefined>(() => undefined);
    // The banner says "retrying" while the API is degraded, so something must
    // actually retry. The probe is an authenticated read: an anonymous one
    // would answer 401 and never read as recovered.
    const { status, report } = useApiStatus({
        recoveryProbe: {
            probe: async () => {
                try {
                    await new KnowledgeBaseApiClient(config.apiBaseURL, {
                        getAccessToken: () => tokenRef.current()
                    }).getKnowledgeBases();
                    return true;
                } catch {
                    return false;
                }
            }
        }
    });
    // Tell the pages when the API comes back, so one whose load failed can retry.
    const [recoveryCount, setRecoveryCount] = useState(0);
    const prevStatus = useRef(status);
    useEffect(() => {
        if (prevStatus.current !== 'ok' && status === 'ok') {
            setRecoveryCount(c => c + 1);
        }
        prevStatus.current = status;
    }, [status]);
    const authClient = useMemo(() => createAuthClient(config.auth), [config.auth]);

    return (
    <RuntimeConfigProvider value={config}>
        <ApiStatusProvider report={report} recoveryCount={recoveryCount}>
        {/* No transitions: the filters live in the address, and a click must see the one before it. */}
        <BrowserRouter basename={config.basePath} useTransitions={false}>
            {/* Inside BrowserRouter: CallbackPage navigates once the exchange lands. */}
            <AuthProvider client={authClient}>
            <TokenBridge target={tokenRef} />
            <AppShell
                headerLeft={
                    <Link to="/" className="app-logo">Knowledge Base</Link>
                }
                headerRight={<HeaderNav />}
            >
                <ApiStatusBanner status={status} serviceName="Knowledge Base API" />
                <Routes>
                    {/*
                      /callback is outside the gate on purpose: it is how a user
                      BECOMES authenticated, so gating it would deadlock the login.
                    */}
                    <Route path="/callback" element={<CallbackPage client={authClient} />} />
                    <Route
                        path="*"
                        element={
                            <Protected>
                                <Routes>
                                    <Route path="/" element={<GraphPage />} />
                                    <Route path="*" element={<Navigate to="/" replace />} />
                                </Routes>
                            </Protected>
                        }
                    />
                </Routes>
            </AppShell>
            </AuthProvider>
        </BrowserRouter>
        </ApiStatusProvider>
    </RuntimeConfigProvider>
    );
};
