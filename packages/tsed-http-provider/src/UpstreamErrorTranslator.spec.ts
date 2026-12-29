import axios, { type AxiosInstance } from 'axios';
import AxiosMockAdapter from 'axios-mock-adapter';
import { BrokenCircuitError, TaskCancelledError } from '@radoslavirha/resilience';
import { beforeEach, describe, expect, it } from 'vitest';
import { attachErrorTranslation } from './attachErrorTranslation.js';

const MockAdapter = AxiosMockAdapter as unknown as new (
    instance: AxiosInstance,
    options?: Record<string, unknown>
) => AxiosMockAdapter;

/** Shape of a Ts.ED exception as these tests assert on it. */
interface CapturedError {
    status: number;
    message: string;
    origin?: { response?: { status?: number } };
}

async function captureError(promise: Promise<unknown>): Promise<CapturedError> {
    let captured: unknown;

    try {
        await promise;
    } catch (error) {
        captured = error;
    }

    if (captured === undefined) {
        throw new Error('Expected the request to reject, but it resolved.');
    }

    return captured as CapturedError;
}

describe('UpstreamErrorTranslator', () => {
    let instance: AxiosInstance;
    let mock: AxiosMockAdapter;

    beforeEach(() => {
        instance = axios.create({ baseURL: 'https://spec.test' });
        attachErrorTranslation(instance, 'spec-api');
        mock = new MockAdapter(instance);
    });

    it('leaves a successful response untouched', async () => {
        expect.assertions(1);
        mock.onGet('/ok').reply(200, { ok: true });

        await expect(instance.get('/ok')).resolves.toMatchObject({ status: 200 });
    });

    it('maps an upstream error status to 502, naming the API', async () => {
        expect.assertions(3);
        mock.onGet('/boom').reply(503);

        const error = await captureError(instance.get('/boom'));

        expect(error.status).toBe(502);
        expect(error.message).toContain('spec-api');
        expect(error.message).toContain('503');
    });

    it('maps an unreachable API to 502', async () => {
        expect.assertions(2);
        mock.onGet('/down').networkError();

        const error = await captureError(instance.get('/down'));

        expect(error.status).toBe(502);
        expect(error.message).toContain('could not be reached');
    });

    it('maps a timeout to 504', async () => {
        expect.assertions(2);
        instance.defaults.adapter = () => Promise.reject(new TaskCancelledError());

        const error = await captureError(instance.get('/slow'));

        expect(error.status).toBe(504);
        expect(error.message).toContain('did not respond in time');
    });

    it('passes on the cancellation of a caller that gave up', async () => {
        expect.assertions(1);
        const caller = new AbortController();
        mock.onGet('/slow').reply(() => {
            caller.abort();

            return Promise.reject(new Error('socket hang up'));
        });

        await expect(instance.get('/slow', { signal: caller.signal })).rejects.toSatisfy(axios.isCancel);
    });

    it('maps an open circuit to 503', async () => {
        expect.assertions(2);
        instance.defaults.adapter = () => Promise.reject(new BrokenCircuitError());

        const error = await captureError(instance.get('/anything'));

        expect(error.status).toBe(503);
        expect(error.message).toContain('circuit open');
    });

    it.each([
        ['an unreachable API', new Error('connect ECONNREFUSED 10.0.0.7:8080'), 'External API spec-api could not be reached.'],
        ['a timeout', new TaskCancelledError('Operation timed out after 5000ms'), 'External API spec-api did not respond in time.'],
        ['an open circuit', new BrokenCircuitError(), 'External API spec-api is unavailable (circuit open).']
    ])('keeps the message of the original error out of its own for %s', async (_case, original, message) => {
        expect.assertions(2);
        instance.defaults.adapter = () => Promise.reject(original);

        const error = await captureError(instance.get('/anything'));

        expect(error.message).toBe(message);
        expect(error.origin).toBe(original);
    });

    it('preserves the original error so callers can inspect the upstream status', async () => {
        expect.assertions(1);
        mock.onGet('/missing').reply(404);

        const error = await captureError(instance.get('/missing'));

        expect(error.origin?.response?.status).toBe(404);
    });
});
