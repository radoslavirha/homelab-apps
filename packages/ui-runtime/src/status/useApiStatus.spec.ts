import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useApiStatus } from './useApiStatus.js';
import { classifyError, classifyResponse } from './classifyResponse.js';

beforeEach(() => {
    vi.useFakeTimers();
});

afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
});

/** What the browser does when the network goes or comes back: the property changes, then the event fires. */
const setOnline = (online: boolean): void => {
    vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(online);
    act(() => {
        window.dispatchEvent(new Event(online ? 'online' : 'offline'));
    });
};

describe('useApiStatus', () => {
    it('starts ok', () => {
        const { result } = renderHook(() => useApiStatus());

        expect(result.current.status).toBe('ok');
    });

    it('goes degraded on a 5xx', () => {
        const { result } = renderHook(() => useApiStatus());

        act(() => {
            result.current.report(classifyResponse({ status: 503 })); 
        });

        expect(result.current.status).toBe('degraded');
    });

    it('stays ok on a 4xx — the API answered, the request was wrong', () => {
        const { result } = renderHook(() => useApiStatus());

        act(() => {
            result.current.report(classifyResponse({ status: 422 })); 
        });

        expect(result.current.status).toBe('ok');
    });

    it('goes unreachable when the request never completes', () => {
        const { result } = renderHook(() => useApiStatus());

        act(() => {
            result.current.report(classifyError()); 
        });

        expect(result.current.status).toBe('unreachable');
    });

    it('recovers on the next success', () => {
        const { result } = renderHook(() => useApiStatus());

        act(() => {
            result.current.report(classifyError()); 
        });
        act(() => {
            result.current.report(classifyResponse({ status: 200 })); 
        });

        expect(result.current.status).toBe('ok');
    });

    it('reports unreachable while the browser is offline', () => {
        const { result } = renderHook(() => useApiStatus());

        act(() => {
            window.dispatchEvent(new Event('offline')); 
        });

        expect(result.current.status).toBe('unreachable');
    });

    it('clears unreachable when the browser comes back online', () => {
        const { result } = renderHook(() => useApiStatus());

        act(() => {
            window.dispatchEvent(new Event('offline'));
        });
        act(() => {
            window.dispatchEvent(new Event('online'));
        });

        expect(result.current.status).toBe('ok');
    });

    it('does not clear a 5xx degraded status just because the browser came back online', () => {
        const { result } = renderHook(() => useApiStatus());

        act(() => {
            result.current.report(classifyResponse({ status: 503 }));
        });
        act(() => {
            window.dispatchEvent(new Event('online'));
        });

        expect(result.current.status).toBe('degraded');
    });

    it('does not clear unauthenticated when the browser comes back online', () => {
        const { result } = renderHook(() => useApiStatus());

        act(() => {
            result.current.report(classifyResponse({ status: 401 }));
        });
        act(() => {
            window.dispatchEvent(new Event('online'));
        });

        expect(result.current.status).toBe('unauthenticated');
    });

    it('restores unauthenticated, not ok, after an offline→online blip', () => {
        const { result } = renderHook(() => useApiStatus());

        act(() => {
            result.current.report(classifyResponse({ status: 401 }));
        });
        act(() => {
            window.dispatchEvent(new Event('offline'));
        });
        act(() => {
            window.dispatchEvent(new Event('online'));
        });

        expect(result.current.status).toBe('unauthenticated');
    });

    it('restores degraded, not ok, after an offline→online blip', () => {
        const { result } = renderHook(() => useApiStatus());

        act(() => {
            result.current.report(classifyResponse({ status: 503 }));
        });
        act(() => {
            window.dispatchEvent(new Event('offline'));
        });
        act(() => {
            window.dispatchEvent(new Event('online'));
        });

        expect(result.current.status).toBe('degraded');
    });

    it('stays ok when the browser comes back online after the recovery probe has succeeded', async () => {
        const probe = vi.fn().mockResolvedValue(true);
        const { result } = renderHook(() =>
            useApiStatus({ recoveryProbe: { probe, initialDelayMs: 1_000 } }));

        act(() => {
            result.current.report(classifyResponse({ status: 503 }));
        });
        act(() => {
            window.dispatchEvent(new Event('offline'));
        });
        await act(async () => {
            await vi.advanceTimersByTimeAsync(1_000);
        });
        expect(result.current.status).toBe('ok');

        act(() => {
            window.dispatchEvent(new Event('online'));
        });

        expect(result.current.status).toBe('ok');
    });

    it('stays unreachable when a request failed while the browser was offline, until one succeeds', () => {
        const { result } = renderHook(() => useApiStatus());

        setOnline(false);
        act(() => {
            result.current.report(classifyError());
        });
        setOnline(true);
        expect(result.current.status).toBe('unreachable');

        act(() => {
            result.current.report(classifyResponse({ status: 200 }));
        });
        expect(result.current.status).toBe('ok');
    });

    it('does not run the recovery probe while ok', () => {
        const probe = vi.fn().mockResolvedValue(true);
        renderHook(() => useApiStatus({ recoveryProbe: { probe } }));

        act(() => {
            vi.advanceTimersByTime(60_000); 
        });

        expect(probe).not.toHaveBeenCalled();
    });

    it('polls with backoff while degraded and stops on recovery', async () => {
        const probe = vi.fn()
            .mockResolvedValueOnce(false)
            .mockResolvedValueOnce(true);
        const { result } = renderHook(() =>
            useApiStatus({ recoveryProbe: { probe, initialDelayMs: 1_000 } }));

        act(() => {
            result.current.report(classifyError()); 
        });

        await act(async () => {
            await vi.advanceTimersByTimeAsync(1_000); 
        });
        expect(probe).toHaveBeenCalledTimes(1);

        // Backed off: nothing at +1000, the second attempt lands at +2000.
        await act(async () => {
            await vi.advanceTimersByTimeAsync(1_000); 
        });
        expect(probe).toHaveBeenCalledTimes(1);

        await act(async () => {
            await vi.advanceTimersByTimeAsync(1_000); 
        });
        expect(probe).toHaveBeenCalledTimes(2);
        expect(result.current.status).toBe('ok');

        // Recovered, so polling stops — no further calls however long we wait.
        await act(async () => {
            await vi.advanceTimersByTimeAsync(60_000); 
        });
        expect(probe).toHaveBeenCalledTimes(2);
    });

    it('treats a throwing probe as not-yet-recovered', async () => {
        const probe = vi.fn().mockRejectedValue(new Error('still down'));
        const { result } = renderHook(() =>
            useApiStatus({ recoveryProbe: { probe, initialDelayMs: 1_000 } }));

        act(() => {
            result.current.report(classifyError()); 
        });
        await act(async () => {
            await vi.advanceTimersByTimeAsync(1_000); 
        });

        expect(result.current.status).toBe('unreachable');
    });

    it('stops polling on unmount', async () => {
        const probe = vi.fn().mockResolvedValue(false);
        const { result, unmount } = renderHook(() =>
            useApiStatus({ recoveryProbe: { probe, initialDelayMs: 1_000 } }));

        act(() => {
            result.current.report(classifyError()); 
        });
        await act(async () => {
            await vi.advanceTimersByTimeAsync(1_000); 
        });
        const callsBefore = probe.mock.calls.length;

        unmount();
        await act(async () => {
            await vi.advanceTimersByTimeAsync(60_000); 
        });

        expect(probe).toHaveBeenCalledTimes(callsBefore);
    });

    describe('recoveryCount', () => {
        it('counts each way back to ok, and nothing else', () => {
            const { result } = renderHook(() => useApiStatus());
            const reportStatus = (status: number) => act(() => {
                result.current.report(classifyResponse({ status }));
            });

            reportStatus(200);
            reportStatus(503);
            reportStatus(401);
            expect(result.current.recoveryCount).toBe(0);

            reportStatus(200);
            reportStatus(200);
            expect(result.current.recoveryCount).toBe(1);

            setOnline(false);
            setOnline(true);
            expect(result.current.recoveryCount).toBe(2);
        });
    });

    describe('switched off', () => {
        const probe = vi.fn<() => Promise<boolean>>();
        const renderSwitchable = () => renderHook(
            ({ enabled }: { enabled: boolean }) => useApiStatus({ enabled, recoveryProbe: { probe, initialDelayMs: 1_000 } }),
            { initialProps: { enabled: true } }
        );

        beforeEach(() => {
            probe.mockReset().mockResolvedValue(false);
        });

        it('drops the status for good, and that is no recovery', () => {
            const { result, rerender } = renderSwitchable();
            act(() => {
                result.current.report(classifyResponse({ status: 503 }));
            });

            rerender({ enabled: false });
            expect(result.current.status).toBe('ok');

            rerender({ enabled: true });
            expect(result.current.status).toBe('ok');
            expect(result.current.recoveryCount).toBe(0);
        });

        it('ignores an answer that is still on its way', () => {
            const { result, rerender } = renderSwitchable();
            const { report } = result.current;

            rerender({ enabled: false });
            act(() => {
                report(classifyResponse({ status: 503 }));
            });
            expect(result.current.status).toBe('ok');

            rerender({ enabled: true });
            expect(result.current.status).toBe('ok');
        });

        it('says that the browser is offline, and sends no probe', async () => {
            const { result, rerender } = renderSwitchable();
            rerender({ enabled: false });

            setOnline(false);
            expect(result.current.status).toBe('unreachable');
            await act(async () => {
                await vi.advanceTimersByTimeAsync(60_000);
            });
            expect(probe).not.toHaveBeenCalled();

            setOnline(true);
            expect(result.current.status).toBe('ok');
        });

        it('goes on saying that the browser is offline when a request failed before', () => {
            const { result, rerender } = renderSwitchable();
            setOnline(false);
            act(() => {
                result.current.report(classifyError());
            });

            rerender({ enabled: false });
            expect(result.current.status).toBe('unreachable');

            setOnline(true);
            expect(result.current.status).toBe('ok');
        });

        it('stops a probe that has begun', async () => {
            const { result, rerender } = renderSwitchable();
            act(() => {
                result.current.report(classifyResponse({ status: 503 }));
            });
            await act(async () => {
                await vi.advanceTimersByTimeAsync(1_000);
            });
            expect(probe).toHaveBeenCalledOnce();

            rerender({ enabled: false });
            await act(async () => {
                await vi.advanceTimersByTimeAsync(60_000);
            });

            expect(probe).toHaveBeenCalledOnce();
        });
    });
});
