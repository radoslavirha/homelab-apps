import { useMemo, useRef } from 'react';
import { useAuth } from '@radoslavirha/react-auth';
import { useReportApiOutcome, useRuntimeConfig } from '@radoslavirha/react-runtime';
import { KnowledgeBaseApiClient } from './KnowledgeBaseApiClient.js';
import type { RuntimeConfig } from '../runtime/RuntimeConfig.js';

/**
 * The client every page uses, wired to the config, the status banner and the access token.
 *
 * The auth functions and the outcome reporter are read through a ref: a token renewal gives
 * `getAccessToken` a new identity, and a rebuilt client would re-run every page's load effect.
 */
export const useKnowledgeBaseApiClient = (): KnowledgeBaseApiClient => {
    const config = useRuntimeConfig<RuntimeConfig>();
    const report = useReportApiOutcome();
    const { getAccessToken, refuseAccessToken } = useAuth();

    const latest = useRef({ report, getAccessToken, refuseAccessToken });
    latest.current = { report, getAccessToken, refuseAccessToken };

    return useMemo(
        () => new KnowledgeBaseApiClient(config.apiBaseURL, {
            onOutcome: outcome => latest.current.report(outcome),
            getAccessToken: () => latest.current.getAccessToken(),
            onTokenRefused: token => latest.current.refuseAccessToken(token)
        }),
        [config.apiBaseURL]
    );
};
