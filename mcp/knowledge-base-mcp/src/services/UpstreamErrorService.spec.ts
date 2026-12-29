import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { AuthStrategy, HttpProviderService } from '@radoslavirha/tsed-http-provider';
import { BadGateway, BadRequest, Conflict, GatewayTimeout, NotFound, NotImplemented } from '@tsed/exceptions';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ExternalApi } from '../models/config/ExternalApi.enum.js';
// registers the HttpProviderService override bound to this server's config
import '../providers/HttpProviderProvider.js';
import { ConfigService } from './ConfigService.js';
import { UpstreamErrorService } from './UpstreamErrorService.js';

/** As http-provider reports an upstream answer: a BadGateway whose origin is the Axios error. */
const upstream = (status: number, data?: unknown): BadGateway => new BadGateway(
    `External API KNOWLEDGE_BASE_API responded with ${status}`,
    Object.assign(new Error(`Request failed with status code ${status}`), { isAxiosError: true, response: { status, data } })
);

/** The error body knowledge-base-api answers a stale version with. */
const STALE = {
    name: 'CONFLICT',
    message: 'work/2026-10-20-x/spec.md has changed since version b1. Apply your change to the current document and write it with its version.',
    status: 409,
    errors: [],
    data: { current: { content: '# Now', version: 'b2' } }
};

describe('UpstreamErrorService', () => {
    let errors: UpstreamErrorService;

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        errors = PlatformTest.get<UpstreamErrorService>(UpstreamErrorService);
    });
    afterEach(PlatformTest.reset);

    describe('status', () => {
        it('is the status the API answered with', () => {
            expect(errors.status(upstream(404))).toBe(404);
        });

        it('is undefined when the API did not answer, or the error is no HTTP exception', () => {
            expect(errors.status(new GatewayTimeout('did not respond in time'))).toBeUndefined();
            expect(errors.status(new TypeError('x'))).toBeUndefined();
        });
    });

    describe('status (token request)', () => {
        it('is undefined when the failed request was the token endpoint\'s, not the API\'s', async () => {
            expect.assertions(3);
            const server = createServer((_request, response) => response.writeHead(400).end());
            await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
            const { config } = PlatformTest.get<ConfigService>(ConfigService);
            const api = config.externalApis.KNOWLEDGE_BASE_API;
            if (api.auth?.strategy === AuthStrategy.TokenExchange) {
                api.auth.request.url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/token`;
            }
            const provider = await PlatformTest.invoke<HttpProviderService<ExternalApi>>(HttpProviderService, [{ token: ConfigService, use: { config } }]);

            const error: unknown = await provider.get(ExternalApi.KnowledgeBaseApi).get('/documents').catch((reason: unknown) => reason);
            await new Promise((resolve) => server.close(resolve));

            expect((error as Error).message).toContain('responded with 400');
            expect(errors.status(error)).toBeUndefined();
            expect(errors.explained(error)).toBe(error);
        });
    });

    describe('explained', () => {
        it.each([
            [400, BadRequest, 'id has an anchor: raw/a.md#fact'],
            [404, NotFound, 'Document not found: raw/a.md'],
            [409, Conflict, 'raw/a.md already exists.'],
            [501, NotImplemented, 'Impact is not configured for knowledge base home: its kb.yaml has no impact block.']
        ])('is a %i as the matching exception, with the API\'s message', (status, type, message) => {
            expect(errors.explained(upstream(status, { name: 'X', message, status, errors: [] }))).toEqual(new type(message));
        });

        it('is anything else as it is', () => {
            const forbidden = upstream(403, { name: 'FORBIDDEN', message: 'Forbidden', status: 403 });
            const bug = new TypeError('x');

            expect(errors.explained(forbidden)).toBe(forbidden);
            expect(errors.explained(bug)).toBe(bug);
        });
    });

    describe('refusal', () => {
        it('answers a 409 carrying the current document with a tool error holding it, intact, under `current`', () => {
            const result = errors.refusal(upstream(409, STALE));
            const expected = { status_code: 409, code: 'E_MCP_TOOL_CONFLICT', message: STALE.message, current: { content: '# Now', version: 'b2' } };

            expect(result.isError).toBe(true);
            expect(result.structuredContent).toEqual(expected);
            expect(result.content).toEqual([{ type: 'text', text: JSON.stringify(expected, null, 2) }]);
        });

        it('keeps a current document that is empty: it is still the document', () => {
            const result = errors.refusal(upstream(409, { ...STALE, data: { current: { ...STALE.data.current, content: '' } } }));

            expect(result.structuredContent).toEqual(expect.objectContaining({ current: { content: '', version: 'b2' } }));
        });

        it.each([
            ['null', { data: { current: null } }],
            ['missing', {}]
        ])('throws a 409 whose current document is %s as a conflict, with the API\'s message', (_case, data) => {
            const body = {
                name: 'CONFLICT',
                message: 'The source refused to create work/x/spec.md twice, though it does not exist. Try again.',
                status: 409,
                errors: [],
                ...data
            };

            expect(() => errors.refusal(upstream(409, body))).toThrow(new Conflict(body.message));
        });

        it.each([
            [400, BadRequest, 'The note is not valid: alternativesRejected is required for a DECISION.'],
            [404, NotFound, 'work/2026-10-20-x/spec.md no longer exists.'],
            [501, NotImplemented, 'Knowledge base home has a paperless source, which cannot be written.']
        ])('throws a %i as the matching tool error, with the API\'s message', (status, type, message) => {
            expect(() => errors.refusal(upstream(status, { name: 'X', message, status, errors: [] }))).toThrow(new type(message));
        });

        it('falls back to the error\'s own message when the API sent no body it explains itself in', () => {
            const error = upstream(404, 'Not Found');

            expect(() => errors.refusal(error)).toThrow(new NotFound(error.message));
        });

        it('throws anything else as it is: no answer, a status the API does not explain, no HTTP exception', () => {
            const timeout = new GatewayTimeout('did not respond in time');
            const forbidden = upstream(403, { name: 'FORBIDDEN', message: 'Forbidden', status: 403 });
            const bug = new TypeError('x');

            expect(() => errors.refusal(timeout)).toThrow(timeout);
            expect(() => errors.refusal(forbidden)).toThrow(forbidden);
            expect(() => errors.refusal(bug)).toThrow(bug);
        });
    });
});
