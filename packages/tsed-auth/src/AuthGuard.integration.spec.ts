import { TEST_METHOD, TestTokenMinter } from '@radoslavirha/auth/testing';
import { BaseLogger } from '@radoslavirha/tsed-logger';
import { PlatformTest } from '@tsed/platform-http/testing';
import SuperTest from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TestServer } from './test/TestServer.js';

/** `Authorization` of a caller the test server trusts, holding these roles. */
const callerWith = async (...roles: string[]): Promise<string> =>
    `Bearer ${await TestTokenMinter.mint({ subject: 'jdoe', claims: { roles } })}`;

describe('AuthGuard — a route guarded by a bearer method', () => {
    let request: SuperTest.Agent;

    beforeEach(PlatformTest.bootstrap(TestServer));
    beforeEach(() => {
        request = SuperTest.agent(PlatformTest.callback());
    });
    afterEach(async () => {
        vi.restoreAllMocks();
        await PlatformTest.reset();
    });

    it('admits a caller with a good token and hands the principal to the route', async () => {
        expect.assertions(2);

        const response = await request.get('/things').set('Authorization', await callerWith());

        expect(response.status).toBe(200);
        expect(response.text).toBe('jdoe');
    });

    it('answers 401 with a challenge when there is no credential, and logs why', async () => {
        expect.assertions(3);
        const info = vi.spyOn(BaseLogger.prototype, 'info');

        const response = await request.get('/things');

        expect(response.status).toBe(401);
        expect(response.headers['www-authenticate']).toBe('Bearer');
        expect(info.mock.calls).toEqual([
            ['Authentication refused', { event: 'AUTH_REFUSED', methods: [TEST_METHOD], reason: 'missing' }]
        ]);
    });

    it('answers 401 to a token of another audience, and tells only the log that the audience was the reason', async () => {
        expect.assertions(4);
        const info = vi.spyOn(BaseLogger.prototype, 'info');

        const response = await request
            .get('/things')
            .set('Authorization', `Bearer ${await TestTokenMinter.mint({ audience: 'another-api' })}`);

        expect(response.status).toBe(401);
        expect(response.headers['www-authenticate']).toBe('Bearer error="invalid_token"');
        expect(response.text).not.toContain('audience');
        expect(info.mock.calls).toEqual([
            ['Authentication refused', { event: 'AUTH_REFUSED', methods: [TEST_METHOD], reason: 'wrong-audience', detail: expect.any(String) }]
        ]);
    });

    it('opens an anonymous route to everybody, and shows it no caller even for a good token', async () => {
        expect.assertions(4);

        const without = await request.get('/things/public');
        const signedIn = await request.get('/things/public').set('Authorization', await callerWith());

        expect(without.status).toBe(200);
        expect(without.text).toBe('anonymous');
        expect(signedIn.status).toBe(200);
        expect(signedIn.text).toBe('anonymous');
    });

    it('answers 403 without a challenge when the role of the class is missing, and logs who lacked what', async () => {
        expect.assertions(4);
        const info = vi.spyOn(BaseLogger.prototype, 'info');

        const response = await request.get('/roled').set('Authorization', await callerWith('qr-manager.admin'));

        expect(response.status).toBe(403);
        expect(response.headers).not.toHaveProperty('www-authenticate');
        expect(response.text).not.toContain('qr-manager.reader');
        expect(info.mock.calls).toEqual([
            ['Insufficient permissions', { event: 'AUTH_FORBIDDEN', subject: 'jdoe', requiredRoles: [['qr-manager.reader']] }]
        ]);
    });

    it.each([
        { path: '/roled', roles: ['qr-manager.reader'], status: 200 },
        { path: '/roled/admin-only', roles: ['qr-manager.reader'], status: 403 },
        { path: '/roled/admin-only', roles: ['qr-manager.admin'], status: 403 },
        { path: '/roled/admin-only', roles: ['qr-manager.reader', 'qr-manager.admin'], status: 200 },
        { path: '/roled/either', roles: ['qr-manager.reader', 'qr-manager.editor'], status: 200 }
    ])('asks for the role of the class and one of the method: $path with $roles answers $status', async ({ path, roles, status }) => {
        expect.assertions(1);

        const response = await request.get(path).set('Authorization', await callerWith(...roles));

        expect(response.status).toBe(status);
    });
});

describe('AuthGuard — a route guarded by an unauthenticated method', () => {
    let request: SuperTest.Agent;

    beforeEach(PlatformTest.bootstrap(TestServer));
    beforeEach(() => {
        request = SuperTest.agent(PlatformTest.callback());
    });
    afterEach(PlatformTest.reset);

    it('answers 200 with no credential, as the configured default subject', async () => {
        expect.assertions(2);

        const response = await request.get('/open');

        expect(response.status).toBe(200);
        expect(response.text).toBe('developer');
    });

    it('ignores an Authorization header rather than refusing it', async () => {
        expect.assertions(2);

        const response = await request.get('/open').set('Authorization', 'Bearer not-a-jwt');

        expect(response.status).toBe(200);
        expect(response.text).toBe('developer');
    });

    it('takes the subject label from the configured header', async () => {
        expect.assertions(1);

        const response = await request.get('/open').set('X-User', 'jane.doe');

        expect(response.text).toBe('jane.doe');
    });

    it('answers 403 when the route needs a role the entry does not grant', async () => {
        expect.assertions(1);

        expect((await request.get('/open/admin')).status).toBe(403);
    });
});
