import { createElement, type ReactNode } from 'react';
import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiStatusProvider, useApiRecoveryCount, useReportApiOutcome } from './ApiStatusContext.js';

const wrapperWith = (props: { report: () => void; recoveryCount?: number }) =>
    ({ children }: { children: ReactNode }) => createElement(ApiStatusProvider, { ...props, children });

afterEach(() => {
    vi.restoreAllMocks();
});

describe('useReportApiOutcome', () => {
    it('returns the function of the provider', () => {
        const report = vi.fn();

        const { result } = renderHook(() => useReportApiOutcome(), { wrapper: wrapperWith({ report }) });

        expect(result.current).toBe(report);
    });

    it('throws outside of the provider', () => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);

        expect(() => renderHook(() => useReportApiOutcome())).toThrow('outside of <ApiStatusProvider>');
    });
});

describe('useApiRecoveryCount', () => {
    it('returns the counter of the provider', () => {
        const { result } = renderHook(() => useApiRecoveryCount(), {
            wrapper: wrapperWith({ report: vi.fn(), recoveryCount: 3 })
        });

        expect(result.current).toBe(3);
    });

    it('is 0 when the app does not count', () => {
        const { result } = renderHook(() => useApiRecoveryCount(), { wrapper: wrapperWith({ report: vi.fn() }) });

        expect(result.current).toBe(0);
    });
});
