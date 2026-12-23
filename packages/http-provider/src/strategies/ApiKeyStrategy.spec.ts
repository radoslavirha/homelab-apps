import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthStrategy, type ApiKeyAuth, type ApiKeySource } from '../schemas/auth.schema.js';
import { ApiKeyStrategy } from './ApiKeyStrategy.js';

vi.mock('node:fs/promises', () => ({
    readFile: vi.fn()
}));

import { readFile } from 'node:fs/promises';

const configWith = (key: ApiKeySource): ApiKeyAuth => ({
    strategy: AuthStrategy.ApiKey,
    key,
    transport: { headers: [{ name: 'Authorization', credential: 'value', prefix: 'Bearer ' }] }
});

describe('ApiKeyStrategy', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('returns an inline key without reading a file', async () => {
        expect.assertions(2);
        const strategy = new ApiKeyStrategy(configWith({ source: 'value', value: 'inline-key' }));

        await expect(strategy.getCredentials()).resolves.toEqual({ value: 'inline-key' });
        expect(readFile).not.toHaveBeenCalled();
    });

    it('reads the key file on every call, without surrounding whitespace', async () => {
        expect.assertions(3);
        vi.mocked(readFile)
            .mockResolvedValueOnce('key-v1\n' as never)
            .mockResolvedValueOnce('  key-v2  ' as never);
        const strategy = new ApiKeyStrategy(configWith({ source: 'file', path: '/run/secrets/key' }));

        await expect(strategy.getCredentials()).resolves.toEqual({ value: 'key-v1' });
        await expect(strategy.getCredentials()).resolves.toEqual({ value: 'key-v2' });
        expect(readFile).toHaveBeenCalledWith('/run/secrets/key', 'utf-8');
    });

    it('rejects when the key file cannot be read', async () => {
        expect.assertions(1);
        vi.mocked(readFile).mockRejectedValue(new Error('ENOENT'));
        const strategy = new ApiKeyStrategy(configWith({ source: 'file', path: '/nowhere' }));

        await expect(strategy.getCredentials()).rejects.toThrow('ENOENT');
    });

    it('rejects an empty key file, naming its path', async () => {
        expect.assertions(1);
        vi.mocked(readFile).mockResolvedValue(' \n' as never);
        const strategy = new ApiKeyStrategy(configWith({ source: 'file', path: '/run/secrets/key' }));

        await expect(strategy.getCredentials()).rejects.toThrow('API key file "/run/secrets/key" is empty');
    });

    it('invalidate() is a no-op', () => {
        const strategy = new ApiKeyStrategy(configWith({ source: 'value', value: 'inline-key' }));

        expect(() => strategy.invalidate()).not.toThrow();
    });
});
