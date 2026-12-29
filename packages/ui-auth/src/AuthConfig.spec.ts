import { describe, expect, it } from 'vitest';
import { AuthConfigSchema } from './AuthConfig.js';

const valid = {
    issuer: 'https://auth.example.com/application/o/qr-manager-server1-sandbox/',
    clientId: 'qr-manager-server1-sandbox',
    scope: 'openid profile email roles',
    redirectUri: 'https://apps.sandbox.server1.homelab.example.com/qr-manager/callback',
    postLogoutRedirectUri: 'https://apps.sandbox.server1.homelab.example.com/qr-manager/'
};

describe('AuthConfigSchema', () => {
    it('accepts a complete block', () => {
        expect(AuthConfigSchema.parse(valid)).toEqual(valid);
    });

    it('accepts an explicit oidc type', () => {
        expect(AuthConfigSchema.parse({ type: 'oidc', ...valid })).toEqual({ type: 'oidc', ...valid });
    });

    it('accepts the explicit unauthenticated variant', () => {
        expect(AuthConfigSchema.parse({ type: 'unauthenticated' })).toEqual({ type: 'unauthenticated' });
    });

    it('rejects a missing or empty auth block, so login is never switched off by omission', () => {
        expect(() => AuthConfigSchema.parse(undefined)).toThrow();
        expect(() => AuthConfigSchema.parse({})).toThrow();
    });

    it('rejects an unknown type', () => {
        expect(() => AuthConfigSchema.parse({ ...valid, type: 'none' })).toThrow();
    });

    it('names the field at fault in a broken OIDC block', () => {
        const result = AuthConfigSchema.safeParse({ ...valid, clientId: '' });

        expect(result.error?.issues[0]?.path).toEqual(['clientId']);
    });

    it('keeps the trailing slash on the issuer', () => {
        // The issuer IS the trailing-slash form; stripping it breaks the iss comparison.
        expect(AuthConfigSchema.parse(valid)).toHaveProperty('issuer', valid.issuer);
    });

    it('rejects a scope missing the roles scope', () => {
        // Without `roles` the API denies everything and the reason is invisible.
        expect(() => AuthConfigSchema.parse({ ...valid, scope: 'openid profile email' })).toThrow();
    });

    it('rejects a scope missing the profile scope', () => {
        // Without `profile` the aud claim comes back a bare string instead of an array.
        expect(() => AuthConfigSchema.parse({ ...valid, scope: 'openid email roles' })).toThrow();
    });

    it('rejects a non-http issuer', () => {
        expect(() => AuthConfigSchema.parse({ ...valid, issuer: 'auth.example.com' })).toThrow();
    });

    it('rejects an empty clientId', () => {
        expect(() => AuthConfigSchema.parse({ ...valid, clientId: '' })).toThrow();
    });

    it('rejects a clientId with an empty segment, the empty-variable case', () => {
        // An empty variable renders as '', so vars.cluster: "" turns
        // qr-manager-{{ .vars.cluster }}-sandbox into qr-manager--sandbox:
        // well-formed, non-empty, and an unknown client at the IdP.
        expect(() => AuthConfigSchema.parse({ ...valid, clientId: 'qr-manager--sandbox' })).toThrow();
    });
});
