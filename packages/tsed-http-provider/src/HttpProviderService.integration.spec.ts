import { once } from 'node:events';
import { createServer, type RequestListener, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { BaseLogger } from '@radoslavirha/tsed-logger';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HttpProviderService } from './HttpProviderService.js';
import { TestServer } from './test/TestServer.js';

const servers: Server[] = [];

const listen = async (listener: RequestListener): Promise<{ server: Server; url: string }> => {
    const server = createServer(listener).listen(0, '127.0.0.1');
    servers.push(server);
    await once(server, 'listening');

    return { server, url: `http://127.0.0.1:${(server.address() as AddressInfo).port}` };
};

describe('HttpProviderService in a running server', () => {
    let upstream: { server: Server; url: string };
    let api: { server: Server; url: string };

    beforeEach(async () => {
        // Never answers, so that only the client can end the call.
        upstream = await listen(() => undefined);
        await PlatformTest.bootstrap(TestServer, {
            imports: [{ token: HttpProviderService, use: new HttpProviderService({ upstream: { baseURL: upstream.url } }) }]
        })();
        api = await listen(PlatformTest.callback());
    });

    afterEach(async () => {
        vi.restoreAllMocks();
        for (const server of servers.splice(0)) {
            server.closeAllConnections();
            server.close();
        }
        await PlatformTest.reset();
    });

    it('ends the call and logs two warnings and no error when the client disconnects', async () => {
        expect.assertions(4);
        const warn = vi.spyOn(BaseLogger.prototype, 'warn');
        const error = vi.spyOn(BaseLogger.prototype, 'error');
        const client = new AbortController();
        const called = once(upstream.server, 'request');
        const answer = fetch(`${api.url}/things`, { signal: client.signal });
        const [call] = await called as [{ once: (event: 'close', listener: () => void) => void }];
        const ended = new Promise<void>((resolve) => call.once('close', resolve));

        client.abort();

        await expect(answer).rejects.toThrow('aborted');
        await expect(ended).resolves.toBeUndefined();
        await vi.waitUntil(() => warn.mock.calls.length === 2);
        expect(warn.mock.calls).toEqual(expect.arrayContaining([
            ['Request aborted', expect.objectContaining({ method: 'GET', url: '/things' })],
            ['Upstream HTTP request aborted', expect.objectContaining({ provider: 'upstream', url: `${upstream.url}/slow` })]
        ]));
        expect(error).not.toHaveBeenCalled();
    });
});
