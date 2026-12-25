import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Anchor, Container, Group, Text } from '@mantine/core';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell, ApiStatusBanner } from '@radoslavirha/ui-kit';
import { useApiStatus } from '@radoslavirha/ui-runtime';
import { AuthProvider, createAuthClient, useAuth } from '@radoslavirha/ui-auth';
import { HeaderLink } from './components/HeaderLink.js';
import { QrCodeListPage } from './pages/QrCodeListPage.js';
import { QrCodeDetailPage } from './pages/QrCodeDetailPage.js';
import { QrCodeCreatePage } from './pages/QrCodeCreatePage.js';
import { CallbackPage } from './pages/CallbackPage.js';
import { SignInPage } from './pages/SignInPage.js';
import { createQrCodesClient } from './api/qrCodes.js';
import { RuntimeConfigProvider } from './runtime/RuntimeConfigContext.js';
import { ApiStatusProvider } from './runtime/ApiStatusContext.js';
import type { RuntimeConfig } from './runtime/RuntimeConfig.js';

interface Props {
    config: RuntimeConfig;
}

/**
 * Nothing of the application renders until the user is known to be signed in.
 *
 * `loading` is not merely "waiting": the provider may be about to navigate the
 * page to the IdP to pick up an existing SSO session. Rendering the app, or the
 * sign-in page, during that window would flash the wrong thing every time.
 */
const Protected = ({ children }: { children: ReactNode }) => {
    const { state } = useAuth();

    if (state === 'loading') {
        return <Text role="status" ta="center" py="xl">Loading…</Text>;
    }

    if (state === 'anonymous') {
        return <SignInPage />;
    }

    return <>{children}</>;
};

/** The nav is part of the application, so it stays hidden until sign-in too. */
const HeaderNav = () => {
    const { state } = useAuth();

    if (state !== 'authenticated') {
        return null;
    }

    return (
        <Group component="nav" gap="xs" wrap="nowrap">
            <HeaderLink to="/admin" end>List</HeaderLink>
            <HeaderLink to="/admin/new">New</HeaderLink>
        </Group>
    );
};

/**
 * The page frame, inside `AuthProvider` because the menu of the header shows who is signed in.
 *
 * "Log out" really logs out: the provider's invalidation flow ends the IdP session, so this signs the user out of every
 * app behind it rather than leaving a session that silently signs them back in.
 */
const Shell = ({ children }: { children: ReactNode }) => {
    const { state, username, logout } = useAuth();

    return (
        <AppShell
            headerLeft={
                <Anchor component={Link} to="/admin" c="bright" fw={700} underline="never">QR Manager</Anchor>
            }
            headerRight={<HeaderNav />}
            session={state === 'authenticated' ? { userName: username, onLogout: () => void logout() } : undefined}
        >
            <Container size="sm" p={0}>{children}</Container>
        </AppShell>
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
    // actually retry. The probe is an authenticated list call: an anonymous one
    // would answer 401 and never read as recovered.
    const { status, report } = useApiStatus({
        recoveryProbe: {
            probe: async () => {
                try {
                    await createQrCodesClient(config.apiBaseURL, {
                        getAccessToken: () => tokenRef.current()
                    }).list({});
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
        <BrowserRouter basename={config.basePath}>
            {/* Inside BrowserRouter: CallbackPage navigates once the exchange lands. */}
            <AuthProvider client={authClient}>
            <TokenBridge target={tokenRef} />
            <Shell>
                <ApiStatusBanner status={status} serviceName="QR Manager API" />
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
                                    <Route path="/" element={<Navigate to="/admin" replace />} />
                                    <Route path="/admin" element={<QrCodeListPage />} />
                                    <Route path="/admin/new" element={<QrCodeCreatePage />} />
                                    <Route path="/admin/:id" element={<QrCodeDetailPage />} />
                                    <Route path="*" element={<Navigate to="/admin" replace />} />
                                </Routes>
                            </Protected>
                        }
                    />
                </Routes>
            </Shell>
            </AuthProvider>
        </BrowserRouter>
        </ApiStatusProvider>
    </RuntimeConfigProvider>
    );
};
