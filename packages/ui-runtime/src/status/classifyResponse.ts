import type { RequestOutcome } from './ApiStatus.js';

/** Classifies a completed response by status code. */
export const classifyResponse = (response: { readonly status: number }): RequestOutcome => {
    if (response.status >= 500) {
        return { kind: 'server-error', status: response.status };
    }
    // Checked before the generic 4xx branch, and it has to be: these two say the
    // caller is not accepted, where every other 4xx says the request was wrong.
    if (response.status === 401) {
        return { kind: 'unauthorized', status: response.status };
    }
    if (response.status === 403) {
        return { kind: 'forbidden', status: response.status };
    }
    if (response.status >= 400) {
        return { kind: 'client-error', status: response.status };
    }
    return { kind: 'success' };
};

/**
 * Classifies a thrown error. `fetch` rejects when no answer came — DNS, TLS,
 * connection refused, offline — which is a reachability problem, not an
 * application one. It also rejects when the app aborted the request itself: that
 * says nothing about the backend, so the caller does not report it.
 */
export const classifyError = (): RequestOutcome => ({ kind: 'network' });
