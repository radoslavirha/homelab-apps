import { describe, expect, it, vi, afterEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { useKnowledgeBaseApiClient } from './useKnowledgeBaseApiClient.js';
import { RuntimeConfigProvider } from '../runtime/RuntimeConfigContext.js';
import { ApiStatusProvider } from '../runtime/ApiStatusContext.js';
import type { RuntimeConfig } from '../runtime/RuntimeConfig.js';

const { useAuth } = vi.hoisted(() => ({ useAuth: vi.fn() }));
vi.mock('@radoslavirha/ui-auth', () => ({ useAuth }));

const config: RuntimeConfig = {
    apiBaseURL: 'http://api.test',
    basePath: '/',
    auth: { type: 'unauthenticated' }
};

const wrapper = ({ children }: { children: ReactNode }) => (
    <RuntimeConfigProvider value={config}>
        <ApiStatusProvider report={vi.fn()}>{children}</ApiStatusProvider>
    </RuntimeConfigProvider>
);

const mockFetch = () => {
    const fetchMock = vi.fn<typeof fetch>().mockImplementation(() => Promise.resolve(new Response(JSON.stringify({ knowledgeBases: [] }))));
    Object.assign(globalThis, { fetch: fetchMock });
    return fetchMock;
};

afterEach(() => {
    vi.restoreAllMocks();
});

describe('useKnowledgeBaseApiClient', () => {
    it('calls the configured API and reads the token per call', async () => {
        expect.assertions(2);
        let current = 'first';
        useAuth.mockReturnValue({ getAccessToken: () => current });
        const fetchMock = mockFetch();

        const { result } = renderHook(() => useKnowledgeBaseApiClient(), { wrapper });
        await result.current.getKnowledgeBases();
        current = 'second';
        await result.current.getKnowledgeBases();

        expect(fetchMock.mock.calls[1][0]).toBe('http://api.test/knowledge-bases');
        expect(new Headers(fetchMock.mock.calls[1][1]?.headers).get('Authorization')).toBe('Bearer second');
    });
});
