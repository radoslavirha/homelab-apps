import { useCallback, useEffect, useRef, useState } from 'react';
import type { ApiStatus, RequestOutcome } from './ApiStatus.js';
import { statusForOutcome } from './ApiStatus.js';

export interface RecoveryProbeOptions {
    /** Resolves true when the backend answers again. Errors count as false. */
    readonly probe: () => Promise<boolean>;
    readonly initialDelayMs?: number;
    readonly maxDelayMs?: number;
}

export interface UseApiStatusOptions {
    /**
     * Off, the app claims to know nothing about its backend: the last status is
     * dropped, `report` is ignored and `recoveryProbe` is not sent. Only an offline
     * browser still shows. For an app with a sign-in: off while nobody is signed in,
     * because an answer to the last session says nothing to the next user.
     */
    readonly enabled?: boolean;
    /**
     * Report `unreachable` while the browser is offline, so a dropped Wi-Fi
     * connection is not blamed on the backend.
     */
    readonly onlineAware?: boolean;
    /**
     * Opt-in recovery polling. Runs ONLY while status is not 'ok', backs off,
     * and stops on the first success. With `recoveryCount` it lets a page whose
     * load failed load again without a reload by hand.
     */
    readonly recoveryProbe?: RecoveryProbeOptions;
}

export interface UseApiStatusResult {
    readonly status: ApiStatus;
    /** Call after every request the app makes. */
    readonly report: (outcome: RequestOutcome) => void;
    /** Changes each time the status goes back to 'ok', so that a page whose last load failed can load again. */
    readonly recoveryCount: number;
}

const DEFAULT_INITIAL_DELAY_MS = 2_000;
const DEFAULT_MAX_DELAY_MS = 60_000;

export const useApiStatus = (options: UseApiStatusOptions = {}): UseApiStatusResult => {
    const { enabled = true, onlineAware = true, recoveryProbe } = options;

    // Two facts, kept apart: what the backend said last, and whether the browser is
    // offline. An `online` event says the network is back, nothing about the backend
    // or the session, so what the backend said shows again.
    const [reported, setReported] = useState<ApiStatus>('ok');
    const [offline, setOffline] = useState(false);
    const known = enabled ? reported : 'ok';
    const status = offline ? 'unreachable' : known;

    // Read when an answer arrives: one to a request from before the switch must not count.
    const enabledRef = useRef(enabled);
    enabledRef.current = enabled;

    const report = useCallback((outcome: RequestOutcome) => {
        if (!enabledRef.current) {
            return;
        }
        // An answer proves that there is a network, whatever the browser says.
        setOffline(onlineAware && outcome.kind === 'network' && !window.navigator.onLine);
        setReported(statusForOutcome(outcome));
    }, [onlineAware]);

    useEffect(() => {
        if (!enabled) {
            setReported('ok');
        }
    }, [enabled]);

    useEffect(() => {
        if (!onlineAware || typeof window === 'undefined') {
            return;
        }
        const goOffline = () => setOffline(true);
        const goOnline = () => setOffline(false);
        window.addEventListener('offline', goOffline);
        window.addEventListener('online', goOnline);
        return () => {
            window.removeEventListener('offline', goOffline);
            window.removeEventListener('online', goOnline);
        };
    }, [onlineAware]);

    // Keep the latest probe without making it a dependency — a caller passing an
    // inline object must not restart the backoff on every render.
    const probeRef = useRef(recoveryProbe);
    probeRef.current = recoveryProbe;

    useEffect(() => {
        if (status === 'ok' || !enabled || !probeRef.current) {
            return;
        }

        const { initialDelayMs = DEFAULT_INITIAL_DELAY_MS, maxDelayMs = DEFAULT_MAX_DELAY_MS } = probeRef.current;
        let cancelled = false;
        let timer: ReturnType<typeof setTimeout> | undefined;
        let delay = initialDelayMs;

        const attempt = async () => {
            // A hidden tab has no user to serve; polling it is pure waste.
            if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
                schedule();
                return;
            }
            let recovered = false;
            try {
                recovered = await (probeRef.current?.probe() ?? Promise.resolve(false));
            } catch {
                recovered = false;
            }
            if (cancelled) {
                return;
            }
            if (recovered) {
                report({ kind: 'success' });
                return;
            }
            delay = Math.min(delay * 2, maxDelayMs);
            schedule();
        };

        const schedule = () => {
            if (!cancelled) {
                timer = setTimeout(() => {
                    void attempt(); 
                }, delay);
            }
        };

        schedule();

        return () => {
            cancelled = true;
            if (timer !== undefined) {
                clearTimeout(timer);
            }
        };
    }, [status, enabled, report]);

    const [recoveryCount, setRecoveryCount] = useState(0);
    const previousStatus = useRef(status);
    useEffect(() => {
        if (enabled && previousStatus.current !== 'ok' && status === 'ok') {
            setRecoveryCount(count => count + 1);
        }
        previousStatus.current = status;
    }, [status, enabled]);

    return { status, report, recoveryCount };
};
