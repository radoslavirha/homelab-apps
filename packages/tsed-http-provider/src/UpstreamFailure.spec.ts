import { NotFound } from '@tsed/exceptions';
import axios, { AxiosError, type AxiosInstance } from 'axios';
import AxiosMockAdapter from 'axios-mock-adapter';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AuthStrategy, type HttpClient } from '@radoslavirha/http-provider';
import type { ExternalApiEntry } from './externalApi.schema.js';
import { HttpProviderService } from './HttpProviderService.js';
import { UpstreamFailure } from './UpstreamFailure.js';

const MockAdapter = AxiosMockAdapter as unknown as new (instance: AxiosInstance) => AxiosMockAdapter;

const TOKEN_URL = 'https://auth.example.com/token';

const TOKEN_EXCHANGE = {
    strategy: AuthStrategy.TokenExchange,
    request: { method: 'POST', url: TOKEN_URL },
    tokenExtractor: 'access_token',
    transport: { headers: [{ name: 'Authorization', credential: 'value', prefix: 'Bearer ' }] }
} satisfies ExternalApiEntry['auth'];

const buildClient = (entry: Partial<ExternalApiEntry> = {}): HttpClient =>
    new HttpProviderService({ api: { baseURL: 'http://api.example.com', ...entry } }).get('api');

const failureOf = async (call: Promise<unknown>): Promise<UpstreamFailure> =>
    call.then(
        () => {
            throw new Error('Expected the call to fail, but it succeeded.');
        },
        (error: unknown) => new UpstreamFailure(error)
    );

describe('UpstreamFailure', () => {
    describe('a failed call', () => {
        it('has the status and the body of the answer', async () => {
            expect.assertions(1);
            const client = buildClient();
            new MockAdapter(client.raw as AxiosInstance).onGet('/items').reply(404, { message: 'No such item' });

            expect(await failureOf(client.get('/items'))).toEqual({
                status: 404,
                body: { message: 'No such item' },
                tokenRequestFailed: false
            });
        });

        it('has neither when no answer came', async () => {
            expect.assertions(1);
            const client = buildClient();
            new MockAdapter(client.raw as AxiosInstance).onGet('/items').networkError();

            expect(await failureOf(client.get('/items'))).toEqual({ status: undefined, body: undefined, tokenRequestFailed: false });
        });

        it('is no failed token request when it goes to an absolute address', async () => {
            expect.assertions(2);
            const client = buildClient();
            new MockAdapter(client.raw as AxiosInstance).onGet('https://files.example.com/a').reply(400);

            const failure = await failureOf(client.get('https://files.example.com/a'));

            expect(failure.status).toBe(400);
            expect(failure.tokenRequestFailed).toBe(false);
        });
    });

    describe('a failed token request', () => {
        let auth: AxiosMockAdapter;

        beforeEach(() => {
            auth = new MockAdapter(axios as unknown as AxiosInstance);
        });
        afterEach(() => auth.restore());

        it('has the status and the body of the token endpoint, and says so', async () => {
            expect.assertions(1);
            auth.onPost(TOKEN_URL).reply(400, { error: 'invalid_client' });

            expect(await failureOf(buildClient({ auth: TOKEN_EXCHANGE }).get('/items'))).toEqual({
                status: 400,
                body: { error: 'invalid_client' },
                tokenRequestFailed: true
            });
        });

        it('says so when the token endpoint did not answer in time', async () => {
            expect.assertions(2);
            auth.onPost(TOKEN_URL).reply(() => new Promise(() => undefined));

            const failure = await failureOf(buildClient({ auth: TOKEN_EXCHANGE, resilience: { timeout: { ms: 20 } } }).get('/items'));

            expect(failure.status).toBeUndefined();
            expect(failure.tokenRequestFailed).toBe(true);
        });

        it('is told from a call that failed after the token was there', async () => {
            expect.assertions(2);
            auth.onPost(TOKEN_URL).reply(200, { access_token: 'token' });
            const client = buildClient({ auth: TOKEN_EXCHANGE });
            new MockAdapter(client.raw as AxiosInstance).onGet('/items').reply(400);

            const failure = await failureOf(client.get('/items'));

            expect(failure.status).toBe(400);
            expect(failure.tokenRequestFailed).toBe(false);
        });
    });

    it('reads an error that was not translated', () => {
        const error = new AxiosError('Conflict', 'ERR_BAD_REQUEST', undefined, undefined, {
            status: 409,
            statusText: 'Conflict',
            data: 'taken',
            headers: {},
            config: { headers: new axios.AxiosHeaders() }
        });

        expect(new UpstreamFailure(error)).toEqual({ status: 409, body: 'taken', tokenRequestFailed: false });
    });

    it.each([
        ['an exception of the app itself', new NotFound('No such item')],
        ['a bug', new TypeError('x is not a function')],
        ['nothing', undefined]
    ])('answers undefined and false for %s', (_case, error) => {
        expect(new UpstreamFailure(error)).toEqual({ status: undefined, body: undefined, tokenRequestFailed: false });
    });
});
