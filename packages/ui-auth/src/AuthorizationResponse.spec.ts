import { afterEach, describe, expect, it } from 'vitest';
import { AuthorizationResponse } from './AuthorizationResponse.js';

afterEach(() => {
    window.history.replaceState(null, '', '/');
});

describe('AuthorizationResponse', () => {
    describe('isInAddress', () => {
        it.each(['?code=abc&state=xyz', '?error=login_required&state=xyz'])('recognises %s', search => {
            window.history.replaceState(null, '', `/callback${search}`);

            expect(AuthorizationResponse.isInAddress()).toBe(true);
        });

        it.each(['', '?code=1', '?error=not-found', '?state=open'])('takes "%s" for the address of a page', search => {
            window.history.replaceState(null, '', `/admin${search}`);

            expect(AuthorizationResponse.isInAddress()).toBe(false);
        });
    });

    describe('removeFromAddress', () => {
        it('removes the answer and keeps the rest of the address and the state of the router', () => {
            window.history.replaceState({ key: 'router' }, '', '/callback?tab=2&code=abc&state=xyz&iss=idp&session_state=s#part');

            AuthorizationResponse.removeFromAddress();

            expect(window.location.pathname + window.location.search + window.location.hash).toBe('/callback?tab=2#part');
            expect(window.history.state).toEqual({ key: 'router' });
        });
    });
});
