import { createContext, createElement, useContext, type ReactElement, type ReactNode } from 'react';
import type { RequestOutcome } from './ApiStatus.js';

/** Null outside the provider: a request that nobody hears about is a mistake in the app. */
const ReportContext = createContext<((outcome: RequestOutcome) => void) | null>(null);

const RecoveryContext = createContext<number>(0);

export interface ApiStatusProviderProps {
    /** `report` of `useApiStatus()`. */
    readonly report: (outcome: RequestOutcome) => void;
    /** `recoveryCount` of `useApiStatus()`. */
    readonly recoveryCount?: number;
    readonly children: ReactNode;
}

/**
 * Lets any page report the outcome of a request, and learn that the API is back,
 * without props through every component between.
 */
export const ApiStatusProvider = ({ report, recoveryCount = 0, children }: ApiStatusProviderProps): ReactElement =>
    createElement(
        ReportContext.Provider,
        { value: report },
        createElement(RecoveryContext.Provider, { value: recoveryCount }, children)
    );

/**
 * A counter that changes whenever the API recovers. A page whose last load
 * failed uses it to load again; a page that loaded fine must ignore it.
 */
export const useApiRecoveryCount = (): number => useContext(RecoveryContext);

export const useReportApiOutcome = (): ((outcome: RequestOutcome) => void) => {
    const report = useContext(ReportContext);
    if (!report) {
        throw new Error('useReportApiOutcome called outside of <ApiStatusProvider>.');
    }
    return report;
};
