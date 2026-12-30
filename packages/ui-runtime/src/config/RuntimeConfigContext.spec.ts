import { createElement, type ReactNode } from 'react';
import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RuntimeConfigProvider, useRuntimeConfig } from './RuntimeConfigContext.js';

afterEach(() => {
    vi.restoreAllMocks();
});

describe('useRuntimeConfig', () => {
    it('returns the value of the provider', () => {
        const value = { apiBaseURL: 'https://api.example.com' };
        const wrapper = ({ children }: { children: ReactNode }) => createElement(RuntimeConfigProvider, { value, children });

        const { result } = renderHook(() => useRuntimeConfig<typeof value>(), { wrapper });

        expect(result.current).toBe(value);
    });

    it('throws outside of the provider', () => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined);

        expect(() => renderHook(() => useRuntimeConfig())).toThrow('outside of <RuntimeConfigProvider>');
    });
});
