import { describe, beforeEach, afterEach, expect, it, vi } from 'vitest';
import { PlatformTest } from '@tsed/platform-http/testing';
import { TestContainersMongo } from '@tsed/testcontainers-mongo';
import SuperTest from 'supertest';
import { TestAgentAuthenticator, TestTokenMinter } from '@radoslavirha/tsed-auth/testing';
import { Server } from '../Server.js';
import { MqttClientProvider } from '../providers/MqttClientProvider.js';
import { getSpec } from '@tsed/schema';
import { CommandController } from './CommandController.js';
import { CommonUtils } from '@radoslavirha/utils';
import type { MiotDevice } from '@radoslavirha/miot-device';
import { DeviceCache } from '../models/DeviceCache.js';
import { MiotSpecV2, MiotSpecV2PropertyAccess, MiotSpecV2PropertyFormat } from '../models/miot-spec-v2/index.js';
import { DeviceStorageService } from '../services/DeviceStorageService.js';
import { MiotDeviceRegistry } from '../services/MiotDeviceRegistry.js';

/**
 * The command surface, which is the one that actuates a device.
 *
 * Guarded like every other route and for the same reason — it is a human
 * surface. It is **not** what stops an unauthorized device command: the same
 * commands arrive over MQTT without passing a controller, and no decorator here
 * reaches that path.
 */
describe('CommandController (integration)', () => {
    let request: SuperTest.Agent;
    let api: SuperTest.Agent;

    beforeEach(TestContainersMongo.bootstrap(Server, {
        imports: [{ token: MqttClientProvider, use: null }]
    }));
    beforeEach(async () => {
        request = SuperTest.agent(PlatformTest.callback());
        // A second agent carrying a valid token as a default header. Two agents
        // rather than one, because `agent.set` is sticky — an authenticated
        // agent cannot also serve the anonymous cases.
        // Carries the admin role, because every route here requires it.
        api = await TestAgentAuthenticator.bearerJwt(SuperTest.agent(PlatformTest.callback()), {
            claims: { roles: ['miot-bridge.admin'] }
        });
    });
    afterEach(() => TestContainersMongo.reset());

    describe('strict request validation', () => {
        it('rejects a quoted number instead of coercing it', async () => {
            await api.post('/command')
                .send({ deviceId: '442', command: 'vacuum:start-sweep', operation: 'ACTION' })
                .expect(400);
        });

        it('rejects null in a required field', async () => {
            await api.post('/command')
                .send({ deviceId: null, command: 'vacuum:start-sweep', operation: 'ACTION' })
                .expect(400);
        });

        it('accepts a numeric deviceId past validation', async () => {
            const response = await api.post('/command')
                .send({ deviceId: 442, command: 'vacuum:start-sweep', operation: 'ACTION' });

            expect(response.status).not.toBe(400);
        });

        it.each(['/command', '/command/raw'])('POST %s answers 400 without a body', async (path) => {
            expect.assertions(2);
            const response = await api.post(path);

            expect(response.status).toBe(400);
            expect(response.body).toMatchObject({ status: 400, message: expect.stringContaining('A request body is required') });
        });

        it.each(['/command', '/command/raw'])('POST %s declares its body as required', (path) => {
            const { paths } = getSpec(CommandController) as unknown as { paths: Record<string, { post?: { requestBody?: { required?: boolean } } }> };

            expect(paths[path]?.post?.requestBody?.required).toBe(true);
        });
    });

    describe('Authentication', () => {
        const routes: ReadonlyArray<readonly [string, string]> = [
            ['post', '/command'],
            ['post', '/command/raw']
        ];

        describe.each(routes)('%s %s', (method, path) => {
            const call = (agent: SuperTest.Agent) => agent[method as 'get'](path);

            it('refuses a caller with no credential', async () => {
                await call(request).expect(401);
            });

            it('refuses a token signed by somebody else', async () => {
                const forged = await TestTokenMinter.mint({ secret: 'a-different-secret-0000000000000' });

                await call(request).set('Authorization', `Bearer ${forged}`).expect(401);
            });

            it('does not answer 401 for a valid token', async () => {
                // Deliberately not asserting a success status. Past the guard these
                // routes want a complete body or a device the empty test database
                // does not have — what matters is that authentication stopped being
                // the reason for the refusal.
                const response = await call(api).send({});

                expect(response.status).not.toBe(401);
            });
        });

        describe('authorization, on top of authentication', () => {
            // `call` above is scoped to the per-route table; these assertions
            // hold for the controller as a whole, so they use one route.
            const probe = (agent: SuperTest.Agent) => agent.post('/command');

            it('refuses a verified caller who lacks the admin role', async () => {
                // 403, not 401: the token is good. Sending this caller back to
                // sign in again would loop them through a login that cannot
                // change the answer.
                const reader = await TestAgentAuthenticator.bearerJwt(SuperTest.agent(PlatformTest.callback()), {
                    claims: { roles: ['miot-bridge.reader'] }
                });

                await probe(reader).expect(403);
            });

            it('refuses a verified caller carrying no roles at all', async () => {
                const nobody = await TestAgentAuthenticator.bearerJwt(SuperTest.agent(PlatformTest.callback()));

                await probe(nobody).expect(403);
            });

            it('answers 401 rather than 403 when there is no credential', async () => {
                // Order matters: authentication first. A missing token must read
                // as "sign in", not "you lack a role".
                await probe(request).expect(401);
            });

            it('leaks the required role to nobody', async () => {
                const nobody = await TestAgentAuthenticator.bearerJwt(SuperTest.agent(PlatformTest.callback()));
                const response = await probe(nobody);

                expect(JSON.stringify(response.body)).not.toContain('miot-bridge.admin');
            });
        });

        describe('the refusals that separate a token from a token for us', () => {
            const probe = () => request.post('/command');

            it('refuses a valid token minted for another audience', async () => {
                const elsewhere = await TestTokenMinter.mint({ audience: 'some-other-api' });

                await probe().set('Authorization', `Bearer ${elsewhere}`).expect(401);
            });

            it('refuses a valid token from another issuer', async () => {
                const elsewhere = await TestTokenMinter.mint({ issuer: 'https://not-our-idp.test/' });

                await probe().set('Authorization', `Bearer ${elsewhere}`).expect(401);
            });

            it('refuses an expired token', async () => {
                const stale = await TestTokenMinter.mint({ expiresIn: '-5m' });

                await probe().set('Authorization', `Bearer ${stale}`).expect(401);
            });

            it('ignores a non-bearer scheme rather than treating it as a bad token', async () => {
                await probe().set('Authorization', 'Basic dXNlcjpwYXNz').expect(401);
            });

            it('leaks nothing about why the credential was refused', async () => {
                // The operator-facing detail names the audience that did not match.
                // Handing it back tells an attacker which part to fix next.
                const elsewhere = await TestTokenMinter.mint({ audience: 'some-other-api' });
                const response = await probe().set('Authorization', `Bearer ${elsewhere}`);

                expect(JSON.stringify(response.body)).not.toContain('some-other-api');
            });
        });
    });

    describe('SET_PROPERTY answer', () => {
        const setProperty = vi.fn();

        beforeEach(() => {
            setProperty.mockReset().mockResolvedValue(undefined);
            const device = CommonUtils.buildModelStrict(DeviceCache, {
                id: 'storage-1',
                deviceId: 442,
                address: '192.168.1.10',
                token: 'a'.repeat(32),
                model: 'xiaomi.vacuum.c102gl',
                specURL: 'u',
                createdAt: new Date(),
                updatedAt: new Date(),
                rawSpec: CommonUtils.buildModelCore(MiotSpecV2, {
                    type: 't',
                    description: 'd',
                    services: [{
                        iid: 2,
                        type: 'urn:miot-spec-v2:service:vacuum:00007810:xiaomi-c102gl:1',
                        description: 's',
                        properties: [{
                            iid: 4,
                            type: 'urn:miot-spec-v2:property:mode:00000008:xiaomi-c102gl:1',
                            description: 'm',
                            format: MiotSpecV2PropertyFormat.UInt8,
                            access: [MiotSpecV2PropertyAccess.Read, MiotSpecV2PropertyAccess.Write],
                            valueList: [{ value: 0, description: 'silent' }, { value: 1, description: 'basic' }]
                        }]
                    }]
                })
            });
            vi.spyOn(PlatformTest.get<DeviceStorageService>(DeviceStorageService), 'getByDeviceId').mockResolvedValue(device);
            vi.spyOn(PlatformTest.get<MiotDeviceRegistry>(MiotDeviceRegistry), 'getOrCreate')
                .mockReturnValue({ setProperty } as unknown as MiotDevice);
        });
        afterEach(() => {
            vi.restoreAllMocks();
        });

        const routes: ReadonlyArray<readonly [string, object]> = [
            ['/command', { deviceId: 442, command: 'vacuum:mode', operation: 'SET_PROPERTY', value: 1 }],
            ['/command/raw', { deviceId: 442, siid: 2, piid: 4, operation: 'SET_PROPERTY', value: 1 }]
        ];

        it.each(routes)('POST %s answers with the value that was set, as JSON', async (path, body) => {
            expect.assertions(2);
            const response = await api.post(path).set('Accept', 'application/json').send(body).expect(200);

            expect(setProperty).toHaveBeenCalledWith(2, 4, 1);
            expect(response.body).toEqual({ value: 1 });
        });

        it.each(routes)('POST %s answers with the bare value that was set, as text', async (path, body) => {
            expect.assertions(2);
            const response = await api.post(path).set('Accept', 'text/plain').send(body).expect(200);

            expect(setProperty).toHaveBeenCalledWith(2, 4, 1);
            expect(response.text).toBe('1');
        });
    });

    it('declares the errors its routes raise', () => {
        expect.assertions(2);
        const { paths } = getSpec(CommandController) as unknown as { paths: Record<string, Record<string, { responses?: object }>> };
        expect(Object.keys(paths['/command']?.post?.responses ?? {})).toEqual(expect.arrayContaining(['400', '404']));
        expect(Object.keys(paths['/command/raw']?.post?.responses ?? {})).toEqual(expect.arrayContaining(['400', '404']));
    });
});
