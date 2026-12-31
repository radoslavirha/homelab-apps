import type { RequestOutcome } from '@radoslavirha/react-runtime';

export interface KnowledgeBaseApiClientOptions {
    /** Called with the outcome of every request, for the degraded-backend banner. */
    readonly onOutcome?: (outcome: RequestOutcome) => void;
    /**
     * Supplies the current access token, or undefined when there is none (the unauthenticated
     * mode never has one). Read on every request, so a renewed token is picked up. The token is
     * minted for knowledge-base-api, so it is given to this client and never put on global `fetch`.
     */
    readonly getAccessToken?: () => string | undefined;
    /** Called with the token of a request that was answered `401`. */
    readonly onTokenRefused?: (token: string) => void;
}
