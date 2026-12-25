import { describe, expect, it } from 'vitest';
import { AuthConfigSchema } from './AuthConfig.js';
import { LocalApiKeyAuthConfigSchema } from './LocalApiKeyAuthConfig.js';

describe('LocalApiKeyAuthConfigSchema', () => {
    it('accepts the variant', () => {
        expect(LocalApiKeyAuthConfigSchema.parse({ type: 'local-api-key' })).toEqual({ type: 'local-api-key' });
    });

    it('is no part of AuthConfigSchema, so a UI that did not add it refuses it', () => {
        expect(AuthConfigSchema.safeParse({ type: 'local-api-key' }).success).toBe(false);
    });
});
