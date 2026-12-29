import { describe, beforeEach, afterEach, expect, it } from 'vitest';
import { PlatformTest } from '@tsed/platform-http/testing';
import { TestContainersMongo } from '@tsed/testcontainers-mongo';
import SuperTest from 'supertest';
import { TestAgentAuthenticator, TestTokenMinter } from '@radoslavirha/tsed-auth/testing';
import { Server } from '../Server.js';
import { MqttClientProvider } from '../providers/MqttClientProvider.js';
import { getSpec } from '@tsed/schema';
import { ModelPropertyOverridesController } from './ModelPropertyOverridesController.js';

/**
 * Per-model property overrides. A write here changes how every device of that
 * model is polled and commanded, so it is the smallest surface with the widest
 * blast radius in the service.
 */
describe('ModelPropertyOverridesController (integration)', () => {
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
        // Carries the admin role, because the write routes here require it.
        api = await TestAgentAuthenticator.bearerJwt(SuperTest.agent(PlatformTest.callback()), {
            claims: { roles: ['miot-bridge.admin'] }
        });
    });
    afterEach(() => TestContainersMongo.reset());

    describe('Authentication', () => {
        const routes: ReadonlyArray<readonly [string, string]> = [
            ['get', '/model-property-overrides'],
            ['post', '/model-property-overrides'],
            ['delete', '/model-property-overrides/671b00000000000000000001']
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
                // routes want a body or a device the empty test database does not
                // have — what matters is that authentication stopped being
                // the reason for the refusal.
                const response = await call(api);

                expect(response.status).not.toBe(401);
            });
        });

        describe('authorization, on top of authentication', () => {
            const withRoles = (...roles: string[]) =>
                TestAgentAuthenticator.bearerJwt(SuperTest.agent(PlatformTest.callback()), { claims: { roles } });

            const writes: ReadonlyArray<readonly [string, string]> = [
                ['post', '/model-property-overrides'],
                ['delete', '/model-property-overrides/671b00000000000000000001']
            ];
            const reads: ReadonlyArray<readonly [string, number]> = [
                ['/model-property-overrides', 200]
            ];

            it.each(writes)('%s %s refuses a verified caller without the admin role', async (method, path) => {
                const reader = await withRoles('miot-bridge.reader');
                const nobody = await withRoles();

                await reader[method as 'post'](path).expect(403);
                await nobody[method as 'post'](path).expect(403);
            });

            it.each(reads)('get %s needs no role', async (path, status) => {
                const nobody = await withRoles();

                await nobody.get(path).expect(status);
            });
        });

        describe('the refusals that separate a token from a token for us', () => {
            const probe = () => request.get('/model-property-overrides');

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

    describe('Overrides', () => {
        it('creates, lists and deletes an override', async () => {
            expect.assertions(2);
            const created = await api.post('/model-property-overrides')
                .send({ model: 'xiaomi.vacuum.c102gl', key: 'turbo-fan', siid: 2, piid: 4, access: ['READ'], values: [] })
                .expect(201);

            const listed = await api.get('/model-property-overrides').expect(200);
            expect(listed.body.overrides).toEqual([expect.objectContaining({ id: created.body.id, key: 'turbo-fan' })]);

            await api.delete(`/model-property-overrides/${created.body.id}`).expect(204);

            const remaining = await api.get('/model-property-overrides').expect(200);
            expect(remaining.body.overrides).toEqual([]);
        });
    });

    it('declares the errors its routes raise', () => {
        expect.assertions(1);
        const { paths } = getSpec(ModelPropertyOverridesController) as unknown as { paths: Record<string, Record<string, { responses?: object }>> };
        expect(Object.keys(paths['/model-property-overrides/{id}']?.delete?.responses ?? {})).toEqual(expect.arrayContaining(['404']));
    });
});
