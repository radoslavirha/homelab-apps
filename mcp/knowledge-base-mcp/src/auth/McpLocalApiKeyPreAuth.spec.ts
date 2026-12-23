import { LOCAL_API_KEY_ISSUER } from '@radoslavirha/auth';
import type { PlatformContext } from '@tsed/platform-http';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { TEST_KEY_ROLES, TEST_KEY_SERVER, TEST_KEYS } from '../test/fixtures.js';
import { McpLocalApiKeyPreAuth } from './McpLocalApiKeyPreAuth.js';

/** A request to the key endpoint carrying `headers`, as platform-mcp hands it to `preAuth`. */
const requestWith = (headers: Record<string, string>): PlatformContext =>
    PlatformTest.createRequestContext({ event: { request: PlatformTest.createRequest({ url: '/keys', headers }), response: PlatformTest.createResponse() } });

describe('McpLocalApiKeyPreAuth', () => {
    let check: McpLocalApiKeyPreAuth;

    // For the logger its refusals go to.
    beforeEach(PlatformTest.create);
    beforeEach(() => {
        check = new McpLocalApiKeyPreAuth('KEY_KB', TEST_KEY_SERVER.auth);
    });
    afterEach(PlatformTest.reset);

    it('admits a user\'s key as that user, with that user\'s roles', async () => {
        expect.assertions(1);

        await expect(check.preAuth(requestWith({ authorization: `Bearer ${TEST_KEYS.jdoe}` }))).resolves.toEqual({
            token: '',
            clientId: '',
            scopes: [],
            extra: {
                principal: {
                    subject: 'jdoe',
                    kind: 'human',
                    roles: [TEST_KEY_ROLES.READER, TEST_KEY_ROLES.EDITOR],
                    issuer: LOCAL_API_KEY_ISSUER
                }
            }
        });
    });

    it('does not admit a request with no credential', async () => {
        expect.assertions(1);

        await expect(check.preAuth(requestWith({}))).resolves.toBeUndefined();
    });

    it('does not admit a key no user has', async () => {
        expect.assertions(1);

        await expect(check.preAuth(requestWith({ authorization: 'Bearer not-a-key' }))).resolves.toBeUndefined();
    });

    it('refuses a user holding none of the endpoint\'s roles', async () => {
        expect.assertions(1);

        await expect(check.preAuth(requestWith({ authorization: `Bearer ${TEST_KEYS.stranger}` }))).rejects.toThrow('Insufficient permissions.');
    });

    it('fails at construction for a key file that is not there', () => {
        const users = { jdoe: { key: { source: 'file' as const, path: '/nowhere/key' }, roles: [TEST_KEY_ROLES.READER], subjectKind: 'human' as const } };

        expect(() => new McpLocalApiKeyPreAuth('KEY_KB', { ...TEST_KEY_SERVER.auth, users })).toThrow('Cannot read the API key file of user \'jdoe\'');
    });
});
