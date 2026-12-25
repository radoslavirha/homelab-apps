import { LOCAL_API_KEY_ISSUER, UNAUTHENTICATED_ISSUER, type Principal } from '@radoslavirha/auth';
import { PrincipalService } from '@radoslavirha/tsed-auth';
import { BadRequest, Forbidden, Unauthorized } from '@tsed/exceptions';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
// registers the AuthenticationService override bound to this API's config
import '../providers/AuthProvider.js';
import { OnBehalfOfService } from './OnBehalfOfService.js';

const service: Principal = { subject: 'ak-development-kb-mcp-client_credentials', kind: 'service', roles: [], issuer: 'https://issuer.test/' };
const person: Principal = { subject: 'jdoe', kind: 'human', roles: [], issuer: 'https://issuer.test/' };
const unauthenticated: Principal = { subject: 'developer', kind: 'human', roles: [], issuer: UNAUTHENTICATED_ISSUER };
const localApiKeyUser: Principal = { subject: 'jdoe', kind: 'human', roles: [], issuer: LOCAL_API_KEY_ISSUER };

describe('OnBehalfOfService', () => {
    let author: OnBehalfOfService;
    let principals: PrincipalService;

    const callerIs = (principal: Principal): void => {
        vi.spyOn(principals, 'require').mockReturnValue(principal);
    };

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        principals = PlatformTest.get<PrincipalService>(PrincipalService);
        author = PlatformTest.get<OnBehalfOfService>(OnBehalfOfService);
    });
    afterEach(PlatformTest.reset);
    afterEach(() => vi.restoreAllMocks());

    describe('for a service behind an IdP', () => {
        beforeEach(() => callerIs(service));

        it('takes the header the caller sent', () => {
            expect(author.resolve('akadmin')).toBe('akadmin');
        });

        it('refuses an absent header: a service account\'s sub is nobody\'s username', () => {
            expect(() => author.resolve(undefined)).toThrow(BadRequest);
        });
    });

    describe('for a person behind an IdP', () => {
        beforeEach(() => callerIs(person));

        it('takes the person\'s own subject when the header is absent', () => {
            expect(author.resolve(undefined)).toBe('jdoe');
        });

        it('accepts a header that names the person', () => {
            expect(author.resolve('jdoe')).toBe('jdoe');
        });

        it('refuses a header that names somebody else', () => {
            expect(() => author.resolve('akadmin')).toThrow(Forbidden);
        });

        it('refuses a malformed header as malformed', () => {
            expect(() => author.resolve('a b')).toThrow(BadRequest);
            expect(() => author.resolve('')).toThrow(BadRequest);
        });

        it('refuses a subject that is no username', () => {
            callerIs({ ...person, subject: 'j doe' });

            expect(() => author.resolve(undefined)).toThrow(BadRequest);
        });
    });

    it('holds a device to its own subject, as a person', () => {
        callerIs({ ...person, subject: 'sensor-1', kind: 'device' });

        expect(author.resolve(undefined)).toBe('sensor-1');
        expect(() => author.resolve('jdoe')).toThrow(Forbidden);
    });

    describe('under an unauthenticated auth entry', () => {
        beforeEach(() => callerIs(unauthenticated));

        it('still prefers the header the caller sent', () => {
            expect(author.resolve('akadmin')).toBe('akadmin');
        });

        it('falls back to the caller\'s own subject when the header is absent', () => {
            expect(author.resolve(undefined)).toBe('developer');
        });

        it('refuses a header that is present but not a username, rather than falling back', () => {
            expect(() => author.resolve('a b')).toThrow(BadRequest);
            expect(() => author.resolve('')).toThrow(BadRequest);
        });
    });

    describe('under a local-api-key auth entry', () => {
        beforeEach(() => callerIs(localApiKeyUser));

        it('still prefers the header the caller sent', () => {
            expect(author.resolve('akadmin')).toBe('akadmin');
        });

        it('falls back to the user\'s own name when the header is absent', () => {
            expect(author.resolve(undefined)).toBe('jdoe');
        });

        it('refuses a header that is present but not a username, rather than falling back', () => {
            expect(() => author.resolve('a b')).toThrow(BadRequest);
            expect(() => author.resolve('')).toThrow(BadRequest);
        });
    });

    it('answers 401 with no caller', () => {
        expect(() => author.resolve(undefined)).toThrow(new Unauthorized('Authentication required.'));
    });
});
