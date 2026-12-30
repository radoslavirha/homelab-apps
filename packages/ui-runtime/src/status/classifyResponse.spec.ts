import { describe, expect, it } from 'vitest';
import { classifyError, classifyResponse } from './classifyResponse.js';
import { statusForOutcome } from './ApiStatus.js';

describe('classifyResponse', () => {
    it.each([200, 201, 204, 304])('treats %i as success', (status) => {
        expect(classifyResponse({ status })).toEqual({ kind: 'success' });
    });

    it.each([400, 404, 422, 499])('treats %i as a client error', (status) => {
        expect(classifyResponse({ status })).toEqual({ kind: 'client-error', status });
    });

    it.each([
        [401, 'unauthorized'],
        [403, 'forbidden']
    ])('treats %i as %s, not as an ordinary client error', (status, kind) => {
        expect(classifyResponse({ status })).toEqual({ kind, status });
    });

    it.each([500, 502, 503])('treats %i as a server error', (status) => {
        expect(classifyResponse({ status })).toEqual({ kind: 'server-error', status });
    });
});

describe('classifyError', () => {
    it('is always a network outcome', () => {
        expect(classifyError()).toEqual({ kind: 'network' });
    });
});

describe('statusForOutcome', () => {
    it('maps a client error to ok — the backend answered', () => {
        expect(statusForOutcome({ kind: 'client-error', status: 422 })).toBe('ok');
    });

    it('maps unauthorized to unauthenticated, never to ok', () => {
        // The defect this exists to prevent: nothing the user types fixes a 401,
        // so reporting the backend as healthy leaves them with no way to know
        // their session ended.
        expect(statusForOutcome({ kind: 'unauthorized', status: 401 })).toBe('unauthenticated');
    });

    it('keeps forbidden apart from unauthenticated — signing in again gives nobody a permission', () => {
        expect(statusForOutcome({ kind: 'forbidden', status: 403 })).toBe('forbidden');
    });

    it('maps a server error to degraded', () => {
        expect(statusForOutcome({ kind: 'server-error', status: 503 })).toBe('degraded');
    });

    it('maps a network failure to unreachable', () => {
        expect(statusForOutcome({ kind: 'network' })).toBe('unreachable');
    });
});
