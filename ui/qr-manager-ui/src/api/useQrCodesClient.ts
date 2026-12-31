import { useMemo, useRef } from 'react';
import { useAuth } from '@radoslavirha/react-auth';
import { useReportApiOutcome, useRuntimeConfig } from '@radoslavirha/react-runtime';
import { createQrCodesClient, type QrCodesClient } from './qrCodes.js';
import type { RuntimeConfig } from '../runtime/RuntimeConfig.js';

/**
 * The client every page should use. Wiring config, outcome reporting and the
 * access token here keeps pages from each constructing their own client and
 * forgetting one of the three.
 *
 * The token is handed over as a getter rather than a value: the client reads it
 * per request, so the memoised client keeps working across a token change
 * without every page having to re-run its effect. The getter (and the outcome
 * reporter) are read through a ref for the same reason: a silent token renewal
 * gives `getAccessToken` a new identity, and rebuilding the client would re-run
 * every page's load effect and wipe unsaved edits.
 *
 * It is passed to THIS client only. The token is minted for qr-manager-api and
 * must not reach a third party, which is why nothing here touches global
 * `fetch`.
 */
export const useQrCodesClient = (): QrCodesClient => {
    const config = useRuntimeConfig<RuntimeConfig>();
    const report = useReportApiOutcome();
    const { getAccessToken } = useAuth();

    const latest = useRef({ report, getAccessToken });
    latest.current = { report, getAccessToken };

    return useMemo(
        () => createQrCodesClient(config.apiBaseURL, {
            onOutcome: outcome => latest.current.report(outcome),
            getAccessToken: () => latest.current.getAccessToken()
        }),
        [config.apiBaseURL]
    );
};
