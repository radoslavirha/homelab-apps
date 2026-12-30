import { afterEach, describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';

afterEach(() => {
    vi.unstubAllGlobals();
    vi.resetModules();
    document.body.innerHTML = '';
});

// The first test loads the whole app: 1 to 2 s, but more than Vitest's 5 s on a busy machine.
describe('main', { timeout: 30_000 }, () => {
    it('starts the app without building code from text, which the script policy of nginx.conf reports', async () => {
        expect.assertions(2);
        document.body.innerHTML = '<div id="root"></div>';
        const config = { apiBaseURL: 'https://api.test', auth: { type: 'local-api-key' } };
        vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockImplementation(() => Promise.resolve(new Response(JSON.stringify(config)))));
        const built: unknown[][] = [];
        vi.stubGlobal('Function', new Proxy(Function, {
            construct: (target, args) => {
                built.push(args);
                return Reflect.construct(target, args) as object;
            }
        }));

        await import('./main.js');

        expect(await screen.findByLabelText('API key')).toBeInTheDocument();
        expect(built).toEqual([]);
    });

    it('says what to do when config.json is missing', async () => {
        document.body.innerHTML = '<div id="root"></div>';
        vi.stubGlobal('fetch', vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 404 })));

        await import('./main.js');

        expect(await screen.findByText(/put config\.json next to index\.html/)).toBeInTheDocument();
        expect(screen.getByText(/config\.json \(HTTP 404\)/)).toBeInTheDocument();
    });
});
