import { createContext, createElement, useContext, type ReactElement, type ReactNode } from 'react';

const RuntimeConfigContext = createContext<object | null>(null);

export interface RuntimeConfigProviderProps<T extends object> {
    /** What `loadRuntimeConfig()` returned. */
    readonly value: T;
    readonly children: ReactNode;
}

export const RuntimeConfigProvider = <T extends object>({ value, children }: RuntimeConfigProviderProps<T>): ReactElement =>
    createElement(RuntimeConfigContext.Provider, { value }, children);

/**
 * The configuration of the app. `T` is the type of the app's own schema; the
 * package cannot check that it is the one the provider got.
 */
export const useRuntimeConfig = <T extends object>(): T => {
    const value = useContext(RuntimeConfigContext);
    if (!value) {
        throw new Error('useRuntimeConfig called outside of <RuntimeConfigProvider>.');
    }
    return value as T;
};
