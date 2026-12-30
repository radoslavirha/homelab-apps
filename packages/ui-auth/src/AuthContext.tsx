import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';
import type { User, UserManager } from 'oidc-client-ts';
import { AuthorizationResponse } from './AuthorizationResponse.js';
import type { AuthClient } from './createAuthClient.js';
import { LocalApiKeyAuthClient } from './LocalApiKeyAuthClient.js';
import { ReturnPath } from './ReturnPath.js';
import { UnauthenticatedAuthClient } from './UnauthenticatedAuthClient.js';

/**
 * `loading` covers both "asking the IdP" and "about to navigate away", so the
 * app never renders itself while the answer is unknown.
 *
 * `unauthenticated` is the configured mode without login: it never changes, and
 * unlike `anonymous` there is nothing to sign in to.
 */
export type AuthState = 'loading' | 'authenticated' | 'anonymous' | 'unauthenticated';

export interface AuthContextValue {
    readonly state: AuthState;
    readonly username?: string;
    readonly roles: string[];
    login(): Promise<void>;
    /**
     * Ends the IdP session, not just this application's.
     *
     * That is a property of the provider's invalidation flow, configured in
     * homelab rather than here: it runs the user_logout stage and then honours
     * post_logout_redirect_uri. Pointed at the *provider* invalidation flow
     * instead, this would leave the session alive and Log out -> Log in would
     * sign the user straight back in with no prompt — which is why there is one
     * button here and not two.
     */
    logout(): Promise<void>;
    /**
     * Settles the provider as signed-out.
     *
     * The callback route owns its page load, so the provider deliberately does
     * not probe there and waits for the userLoaded event instead. When the
     * outcome is "no session" or "failed" there IS no such event, and without
     * this the provider would wait forever — a permanent Loading… where the
     * sign-in page belongs. The callback reports those outcomes here.
     *
     * Someone who is signed in stays so: opening the callback route ends no session.
     */
    resolveAnonymous(): void;
    getAccessToken(): string | undefined;
    /**
     * Report that the API answered `401` to a request with this token.
     *
     * An API key is then forgotten and the user is `anonymous`. With OIDC nothing happens here:
     * the token is renewed on its own schedule, and the app's status banner tells the user.
     */
    refuseAccessToken(token: string): void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const AuthClientContext = createContext<AuthClient | null>(null);

/**
 * Marks that this tab has already asked the IdP whether a session exists.
 *
 * Without it the anonymous case is an infinite redirect: load, prompt=none,
 * come back `login_required`, load, prompt=none... It holds no token and no
 * secret, only the fact that the question has been asked once.
 */
const SSO_ATTEMPTED = 'auth.sso-attempted';

/**
 * How long before expiry the token is renewed.
 *
 * Long enough that an in-flight request cannot outlive the token it was sent
 * with, which is the failure a zero skew produces: renewal fires, the redirect
 * begins, and a request already on the wire arrives after expiry as a 401.
 */
const RENEW_SKEW_MS = 60_000;

/** The longest wait a browser's timer can do, about 24.8 days. A longer one fires at once. */
const MAX_TIMER_MS = 2_147_483_647;

/**
 * How many times in a row a renewal may return an already-expired token before
 * this gives up and shows the sign-in page.
 *
 * The guard exists for clock skew. With the browser far enough ahead of the IdP,
 * every fresh token looks expired on arrival, and renewal-on-expiry becomes a
 * redirect loop that hammers the IdP and never renders. Session storage rather
 * than a ref, because each attempt is a full page navigation.
 */
const RENEW_ATTEMPTS = 'auth.renew-attempts';
const MAX_FUTILE_RENEWALS = 2;

const futileRenewals = (): number => {
    try {
        return Number(window.sessionStorage.getItem(RENEW_ATTEMPTS) ?? '0');
    } catch {
        // Storage blocked. Report the ceiling, so the loop cannot start at all.
        return MAX_FUTILE_RENEWALS;
    }
};

const recordFutileRenewal = (count: number): void => {
    try {
        if (count === 0) {
            window.sessionStorage.removeItem(RENEW_ATTEMPTS);
        } else {
            window.sessionStorage.setItem(RENEW_ATTEMPTS, String(count));
        }
    } catch {
        // Nothing to do; the guard degrades to "do not renew".
    }
};

const ssoAlreadyAttempted = (): boolean => {
    try {
        return window.sessionStorage.getItem(SSO_ATTEMPTED) === '1';
    } catch {
        // Private mode, or storage blocked. Better to skip the SSO probe than
        // to risk the redirect loop it guards.
        return true;
    }
};

const rememberSsoAttempt = (value: boolean): void => {
    try {
        if (value) {
            window.sessionStorage.setItem(SSO_ATTEMPTED, '1');
        } else {
            window.sessionStorage.removeItem(SSO_ATTEMPTED);
        }
    } catch {
        // Nothing to do; the guard degrades to "do not probe".
    }
};

const OidcAuthProvider = ({ client, children }: { client: UserManager; children: ReactNode }) => {
    const [user, setUser] = useState<User | null>(null);
    const [state, setState] = useState<AuthState>('loading');

    /**
     * Asks the identity provider for a token without showing anything to the user.
     *
     * `replace`, because the user went nowhere: the entry of this page in the browser's history is
     * used again, and Back leads to the page before it.
     */
    const askWithoutPrompt = useCallback(
        () =>
            client.signinRedirect({
                prompt: 'none',
                redirectMethod: 'replace',
                state: { returnTo: ReturnPath.ofThisPage() }
            }),
        [client]
    );

    useEffect(() => {
        let cancelled = false;

        const adopt = (next: User | null) => {
            if (cancelled) {
                return;
            }
            setUser(next);
            setState(next ? 'authenticated' : 'anonymous');
        };

        const recover = async () => {
            // Mid-handshake: the callback route owns this page load. Stay `loading` and wait for
            // the userLoaded event. The code in the address has not been exchanged yet, and
            // navigating away now would loop: sign in, come back with a code, leave before the
            // exchange, come back again.
            if (AuthorizationResponse.isInAddress()) {
                return;
            }

            const existing = await client.getUser();
            if (existing && !existing.expired) {
                rememberSsoAttempt(false);
                adopt(existing);
                return;
            }

            // Nothing in memory. Ask the IdP whether this browser already has a
            // session — this is what makes SSO work: signed in at another app,
            // the redirect returns a code and no login form is ever shown.
            //
            // It is a TOP-LEVEL navigation, not an iframe: Authentik sets
            // X-Frame-Options: DENY. The page is leaving, so the state stays
            // `loading` and the app never flashes its anonymous shell.
            // `cancelled` is checked here too, not only in adopt(): StrictMode
            // runs this effect twice, and a discarded run must not navigate the
            // page out from under the live one.
            if (!ssoAlreadyAttempted() && !cancelled) {
                rememberSsoAttempt(true);
                await askWithoutPrompt();
                return;
            }

            adopt(null);
        };

        void recover().catch(() => adopt(null));

        const onLoaded = (next: User) => {
            rememberSsoAttempt(false);
            adopt(next);
        };
        const onUnloaded = () => adopt(null);
        client.events.addUserLoaded(onLoaded);
        client.events.addUserUnloaded(onUnloaded);

        return () => {
            cancelled = true;
            client.events.removeUserLoaded(onLoaded);
            client.events.removeUserUnloaded(onUnloaded);
        };
    }, [client, askWithoutPrompt]);

    /**
     * Renews the access token before it expires, as a top-level `prompt=none`
     * redirect.
     *
     * **This is a full-page navigation, and it has to be.** `automaticSilentRenew`
     * in oidc-client-ts renews through a hidden iframe, and Authentik sets
     * `X-Frame-Options: DENY` on every response — so the library's own mechanism
     * cannot run here at all. The trade is visible: the page reloads roughly
     * every half hour, and unsaved form state does not survive it.
     *
     * The alternative was what shipped: no renewal at all. The token lives 30
     * minutes, so a session simply stopped working after that — and, until the
     * status change in this same batch, said it was healthy while doing so.
     */
    useEffect(() => {
        if (state !== 'authenticated' || !user) {
            return;
        }

        // The callback page owns this load and is mid-exchange. Redirecting from
        // under it would discard the code it is about to trade.
        if (AuthorizationResponse.isInAddress()) {
            return;
        }

        // No expiry information at all. There is nothing to schedule towards,
        // and renewing immediately would turn a missing field into a redirect
        // loop — so leave the session alone and let the API's 401 surface it.
        if (!user.expires_at) {
            return;
        }

        const renewAt = user.expires_at * 1000 - RENEW_SKEW_MS;

        // Already inside the skew window — the tab was asleep, or the clock is
        // off. Renew now, but only so many times: see MAX_FUTILE_RENEWALS.
        if (renewAt <= Date.now()) {
            const attempts = futileRenewals();
            if (attempts >= MAX_FUTILE_RENEWALS) {
                recordFutileRenewal(0);
                setUser(null);
                setState('anonymous');
                return;
            }
            recordFutileRenewal(attempts + 1);
        } else {
            recordFutileRenewal(0);
        }

        const renew = () => {
            void askWithoutPrompt().catch(() => {
                // The redirect could not even be started — no metadata, no
                // network. Leave the session as it is; the token is still
                // valid for the length of the skew window, and the status
                // banner reports the 401s that follow.
            });
        };

        let timer: ReturnType<typeof setTimeout>;
        const wait = () => {
            const delay = renewAt - Date.now();
            timer = delay > MAX_TIMER_MS ? setTimeout(wait, MAX_TIMER_MS) : setTimeout(renew, Math.max(delay, 0));
        };
        wait();

        return () => clearTimeout(timer);
    }, [askWithoutPrompt, state, user]);

    const login = useCallback(async () => {
        // An explicit click, so no prompt=none: the user is asking to be shown
        // the login form if they need one.
        rememberSsoAttempt(false);
        await client.signinRedirect({ state: { returnTo: ReturnPath.ofThisPage() } });
    }, [client]);

    const logout = useCallback(async () => {
        rememberSsoAttempt(true);
        await client.signoutRedirect();
    }, [client]);

    const resolveAnonymous = useCallback(() => {
        setState(current => (current === 'authenticated' ? current : 'anonymous'));
    }, []);

    /**
     * The current access token, or `undefined` once it has expired.
     *
     * The expiry check is the point. Without it the request seam attaches a
     * token the IdP will refuse, turning "your session ended" into a 401 that
     * looks like a permissions bug. Returning nothing produces the same 401 —
     * but honestly, and it is the state renewal is already working to leave.
     */
    const getAccessToken = useCallback(
        () => (user && !user.expired ? user.access_token : undefined),
        [user]
    );

    const value = useMemo<AuthContextValue>(() => {
        // What the token says, not what it should say. The APIs read the claim the same way.
        const claim: unknown = user?.profile['roles'];

        return {
            state,
            username: user?.profile.preferred_username,
            roles: Array.isArray(claim) ? claim.filter((role): role is string => typeof role === 'string') : [],
            login,
            logout,
            resolveAnonymous,
            getAccessToken,
            refuseAccessToken: () => {}
        };
    }, [state, user, login, logout, resolveAnonymous, getAccessToken]);

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

/** Fixed: nothing in the unauthenticated mode can change it. */
const UNAUTHENTICATED: AuthContextValue = {
    state: 'unauthenticated',
    roles: [],
    login: () => Promise.resolve(),
    logout: () => Promise.resolve(),
    resolveAnonymous: () => {},
    getAccessToken: () => undefined,
    refuseAccessToken: () => {}
};

/** The app's own form signs in, through `LocalApiKeyAuthClient.signIn`: it needs the key and an answer. */
const LocalApiKeyAuthProvider = ({ client, children }: { client: LocalApiKeyAuthClient; children: ReactNode }) => {
    const subscribe = useCallback((listener: () => void) => client.subscribe(listener), [client]);
    const key = useSyncExternalStore(subscribe, () => client.getKey());
    const signedIn = key !== undefined;

    const value = useMemo<AuthContextValue>(
        () => ({
            state: signedIn ? 'authenticated' : 'anonymous',
            roles: [],
            login: () => Promise.resolve(),
            logout: () => {
                client.signOut();
                return Promise.resolve();
            },
            resolveAnonymous: () => {},
            getAccessToken: () => client.getKey(),
            refuseAccessToken: token => client.refuse(token)
        }),
        [client, signedIn]
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

const ClientAuthProvider = ({ client, children }: { client: AuthClient; children: ReactNode }) => {
    if (client instanceof UnauthenticatedAuthClient) {
        return <AuthContext.Provider value={UNAUTHENTICATED}>{children}</AuthContext.Provider>;
    }
    if (client instanceof LocalApiKeyAuthClient) {
        return <LocalApiKeyAuthProvider client={client}>{children}</LocalApiKeyAuthProvider>;
    }
    return <OidcAuthProvider client={client}>{children}</OidcAuthProvider>;
};

export const AuthProvider = ({ client, children }: { client: AuthClient; children: ReactNode }) => (
    <AuthClientContext.Provider value={client}>
        <ClientAuthProvider client={client}>{children}</ClientAuthProvider>
    </AuthClientContext.Provider>
);

export const useAuth = (): AuthContextValue => {
    const value = useContext(AuthContext);
    if (!value) {
        throw new Error('useAuth called outside of <AuthProvider>.');
    }
    return value;
};

/** The client of the provider around it. For `AuthCallback`, not exported from the package. */
export const useAuthClient = (): AuthClient => {
    const client = useContext(AuthClientContext);
    if (!client) {
        throw new Error('useAuthClient called outside of <AuthProvider>.');
    }
    return client;
};
