import { AuthorizationResponse } from './AuthorizationResponse.js';
import type { AuthClient } from './createAuthClient.js';
import { LocalApiKeyAuthClient } from './LocalApiKeyAuthClient.js';
import { ReturnPath } from './ReturnPath.js';
import { UnauthenticatedAuthClient } from './UnauthenticatedAuthClient.js';

export type CallbackResult = 'signed-in' | 'no-session' | 'failed';

export interface CallbackOutcome {
    readonly result: CallbackResult;
    /**
     * Absolute path the user was on when the redirect began. Always a page of
     * this site, and never the callback route itself.
     *
     * It matters because renewal is a redirect: without it, every renewal drops
     * whoever was mid-task back on the app's landing page, roughly twice an hour.
     */
    readonly returnTo?: string;
}

const NO_SESSION_ERRORS = ['login_required', 'consent_required', 'interaction_required'];

/**
 * Completes the return leg of a top-level authorization redirect.
 *
 * There is no iframe branch here, and there was one until 2026-09-05. Authentik
 * sets `X-Frame-Options: DENY` on every response, so the hidden-iframe variant
 * cannot run at all — see createAuthClient for the full note.
 *
 * `no-session` is not a failure. It is the answer to a `prompt=none` attempt
 * made on load to pick up an existing SSO session: the IdP redirects back with
 * `error=login_required` to say "nobody is signed in here". The caller renders
 * a sign-in page. Treating it as an error would put an error screen in front of
 * every first-time visitor.
 */
export const handleCallback = async (client: AuthClient): Promise<CallbackOutcome> => {
    // A load of the callback route with no authorization response is what a
    // reload of a failed attempt looks like (the response is stripped below),
    // as is someone typing the URL. There is nothing to exchange, so it is the
    // same answer as a probe that found nobody signed in: render the sign-in page.
    if (client instanceof UnauthenticatedAuthClient || client instanceof LocalApiKeyAuthClient) {
        return { result: 'no-session' };
    }
    if (!AuthorizationResponse.isInAddress()) {
        return { result: 'no-session' };
    }

    try {
        const user = await client.signinRedirectCallback();
        return {
            result: 'signed-in',
            returnTo: ReturnPath.fromState(user.state, client.settings.redirect_uri)
        };
    } catch (err) {
        // An error response is validated and its state consumed by the library,
        // which then throws an ErrorResponse carrying the stored user state —
        // that is how a no-session outcome keeps the deep link it began on.
        // A missing state entry throws a plain Error, so the query string is
        // the fallback for telling `login_required` from a genuine failure.
        const error = (err as { error?: unknown } | null)?.error ?? new URLSearchParams(window.location.search).get('error');
        if (typeof error === 'string' && NO_SESSION_ERRORS.includes(error)) {
            return {
                result: 'no-session',
                returnTo: ReturnPath.fromState((err as { state?: unknown } | null)?.state, client.settings.redirect_uri)
            };
        }
        // An ordinary outcome — a replayed code, a stale state entry, a user
        // who withdrew consent. The page shows a retry; it must not throw into
        // the router.
        //
        // oidc-client-ts deletes the stored state before the exchange, so the
        // `code`/`state` left in the address bar can never succeed again.
        // Remove them, so that reloading starts afresh instead of failing the
        // same way.
        AuthorizationResponse.removeFromAddress();
        return { result: 'failed' };
    }
};
