import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const IMAGE = 'nginx:1.31-alpine';
const template = readFileSync(resolve(__dirname, '../nginx.conf.template'), 'utf8');

/** Every `location` block whose body attaches the Unifi API key. */
const keyedLocations = [...template.matchAll(/location\s+([^{]+)\{([\s\S]*?)\n    \}/g)]
    .filter(([, , body]) => body.includes('X-Api-Key'))
    .map(([, matcher, body]) => ({ matcher: matcher.trim(), body }));

describe('nginx.conf.template Unifi proxy scope', () => {
    it('attaches the API key only to the static-dns endpoint the app calls', () => {
        expect(keyedLocations.length).toBeGreaterThan(0);
        for (const { matcher } of keyedLocations) {
            expect(matcher).toMatch(/static-dns/);
        }
    });

    it('only forwards read requests with the API key', () => {
        for (const { body } of keyedLocations) {
            expect(body).toMatch(/limit_except\s+GET/);
        }
    });

    it('takes only a plain site name from the request and keeps proxy_pass free of nginx variables', () => {
        expect.assertions(keyedLocations.length * 2);
        for (const { matcher, body } of keyedLocations) {
            expect(matcher).toContain('/site/(?<unifi_site>[A-Za-z0-9_-]+)/static-dns$');
            expect(/proxy_pass\s+(\S+);/.exec(body)![1]).toBe('${UNIFI_HOST}');
        }
    });

    it('refuses every other path under /proxy/network/', () => {
        expect(template).toMatch(/location\s+\/proxy\/network\/\s*\{\s*return 404;/);
    });

    describe('UNIFI_HOST handling', () => {
        const entrypoint = (file: string) => resolve(__dirname, '../docker-entrypoint.d', file);
        const normalize = (host: string) =>
            spawnSync('sh', ['-c', `. "$1" && printf %s "$UNIFI_HOST"`, 'sh', entrypoint('09-normalize-unifi-host.envsh')], {
                env: { UNIFI_HOST: host },
                encoding: 'utf8'
            }).stdout;
        const guard = (host: string) =>
            spawnSync('sh', [entrypoint('10-require-unifi-env.sh')], { env: { UNIFI_HOST: host, SECRET_UNIFI_API_KEY: 'k' } });

        it('never renders a proxy_pass URI part when UNIFI_HOST ends in a slash', () => {
            const host = normalize('https://192.168.1.1/');
            const [keyed] = keyedLocations;
            const target = /proxy_pass\s+(\S+);/.exec(keyed.body.replaceAll('${UNIFI_HOST}', host))![1];

            expect(guard(host).status).toBe(0);
            // nginx refuses to load a regex location whose proxy_pass has anything after host[:port].
            expect(target.replace(/^[a-z]+:\/\/[^/]+/i, '')).toBe('');
        });

        it('leaves a host without a trailing slash unchanged', () => {
            expect(normalize('https://192.168.1.1:8443')).toBe('https://192.168.1.1:8443');
        });

        it('refuses a UNIFI_HOST that carries a path', () => {
            expect(guard('https://gw.example/unifi').status).not.toBe(0);
        });
    });

    describe('static SPA files', () => {
        const docker = (...args: string[]): string => execFileSync('docker', args, { stdio: 'pipe' }).toString().trim();
        let container = '';
        let base = '';

        beforeAll(async () => {
            const html = mkdtempSync(join(tmpdir(), 'dashboard-ui-html-'));
            mkdirSync(join(html, 'assets'));
            writeFileSync(join(html, 'index.html'), '<!doctype html><html><head></head><body></body></html>');
            writeFileSync(join(html, 'assets', 'index-n3w.js'), 'export {};');
            execFileSync('chmod', ['-R', 'a+rX', html]);
            const root = resolve(__dirname, '..');
            container = docker(
                'run', '-d', '-p', '127.0.0.1::8080',
                '-e', 'UNIFI_HOST=https://192.0.2.1', '-e', 'SECRET_UNIFI_API_KEY=k',
                '-v', `${join(root, 'nginx.conf.template')}:/etc/nginx/templates/default.conf.template:ro`,
                '-v', `${join(root, 'docker-entrypoint.d/09-normalize-unifi-host.envsh')}:/docker-entrypoint.d/09-normalize-unifi-host.envsh:ro`,
                '-v', `${join(root, 'docker-entrypoint.d/10-require-unifi-env.sh')}:/docker-entrypoint.d/10-require-unifi-env.sh:ro`,
                '-v', `${join(root, 'node_modules/@radoslavirha/nginx-runtime/conf.d/healthz.conf')}:/etc/nginx/snippets/healthz.conf:ro`,
                '-v', `${join(root, 'node_modules/@radoslavirha/nginx-runtime/conf.d/security-headers.conf')}:/etc/nginx/snippets/security-headers.conf:ro`,
                '-v', `${html}:/usr/share/nginx/html:ro`,
                IMAGE
            );
            base = `http://127.0.0.1:${docker('port', container, '8080').split(':').pop()}`;
            for (let i = 0; i < 50; i++) {
                try {
                    await fetch(`${base}/healthz`);
                    return;
                } catch {
                    await new Promise(r => setTimeout(r, 200));
                }
            }
        }, 120_000);

        afterAll(() => {
            if (container) docker('rm', '-f', container);
        });

        it('answers 404 for a hashed asset from a previous build instead of index.html', async () => {
            expect.assertions(2);
            const response = await fetch(`${base}/assets/index-0ld.js`);
            expect(await response.text()).not.toContain('<!doctype html><html><head></head>');
            expect(response.status).toBe(404);
        });

        it('never marks the 404 for a missing hashed asset immutable, so a rollout race is not cached for a year', async () => {
            expect.assertions(2);
            const response = await fetch(`${base}/assets/index-0ld.js`);
            expect(response.status).toBe(404);
            expect(response.headers.get('cache-control') ?? '').not.toMatch(/immutable|max-age/);
        });

        it('serves an existing hashed asset as immutable', async () => {
            expect.assertions(2);
            const response = await fetch(`${base}/assets/index-n3w.js`);
            expect(response.status).toBe(200);
            expect(response.headers.get('cache-control')).toMatch(/immutable/);
        });

        it('makes browsers revalidate index.html so it never points at old asset hashes', async () => {
            expect.assertions(1);
            const response = await fetch(`${base}/`);
            expect(response.headers.get('cache-control') ?? '').toMatch(/no-cache|no-store/);
        });

        it.each([
            { name: 'the page', path: '/', status: 200, cacheControl: 'no-cache' },
            { name: 'a client-side route', path: '/some/route', status: 200, cacheControl: 'no-cache' },
            { name: 'an asset', path: '/assets/index-n3w.js', status: 200, cacheControl: 'public, max-age=31536000, immutable' },
            { name: 'a missing asset', path: '/assets/index-0ld4a5h.js', status: 404, cacheControl: null }
        ])('sends the security headers with $name', async ({ path, status, cacheControl }) => {
            expect.assertions(5);
            const response = await fetch(`${base}${path}`);
            expect(response.status).toBe(status);
            expect(response.headers.get('x-content-type-options')).toBe('nosniff');
            expect(response.headers.get('content-security-policy')).toBe("frame-ancestors 'none'");
            expect(response.headers.get('referrer-policy')).toBe('same-origin');
            // The location's own header is still there.
            expect(response.headers.get('cache-control')).toBe(cacheControl);
        });
    });
});

describe('nginx.conf.template redirects', () => {
    const docker = (...args: string[]): string => execFileSync('docker', args, { stdio: 'pipe' }).toString().trim();
    let container = '';
    let base = '';

    beforeAll(async () => {
        const html = mkdtempSync(join(tmpdir(), 'dashboard-ui-html-'));
        mkdirSync(join(html, 'assets'));
        writeFileSync(join(html, 'index.html'), '<!doctype html><html><head></head><body></body></html>');
        execFileSync('chmod', ['-R', 'a+rX', html]);
        const root = resolve(__dirname, '..');
        container = docker(
            'run', '-d', '-p', '127.0.0.1::8080',
            '-e', 'UNIFI_HOST=https://192.0.2.1', '-e', 'SECRET_UNIFI_API_KEY=k',
            '-v', `${join(root, 'nginx.conf.template')}:/etc/nginx/templates/default.conf.template:ro`,
            '-v', `${join(root, 'docker-entrypoint.d/09-normalize-unifi-host.envsh')}:/docker-entrypoint.d/09-normalize-unifi-host.envsh:ro`,
            '-v', `${join(root, 'docker-entrypoint.d/10-require-unifi-env.sh')}:/docker-entrypoint.d/10-require-unifi-env.sh:ro`,
            '-v', `${join(root, 'node_modules/@radoslavirha/nginx-runtime/conf.d/healthz.conf')}:/etc/nginx/snippets/healthz.conf:ro`,
            '-v', `${join(root, 'node_modules/@radoslavirha/nginx-runtime/conf.d/security-headers.conf')}:/etc/nginx/snippets/security-headers.conf:ro`,
            '-v', `${html}:/usr/share/nginx/html:ro`,
            IMAGE
        );
        base = `http://127.0.0.1:${docker('port', container, '8080').split(':').pop()}`;
        for (let i = 0; i < 50; i++) {
            try {
                await fetch(`${base}/healthz`);
                return;
            } catch {
                await new Promise(r => setTimeout(r, 200));
            }
        }
    }, 120_000);

    afterAll(() => {
        if (container) docker('rm', '-f', container);
    });

    it('redirects a slashless directory to a relative Location, not the container scheme and port', async () => {
        expect.assertions(2);
        const response = await fetch(`${base}/assets`, { redirect: 'manual' });
        expect(response.status).toBe(301);
        expect(response.headers.get('location')).toBe('/assets/');
    });
});

describe('nginx.conf.template Unifi upstream request', () => {
    const docker = (...args: string[]): string => execFileSync('docker', args, { stdio: 'pipe' }).toString().trim();
    let container = '';
    let base = '';

    /** `fetch` normalises a path before sending it; this sends the target exactly as written. */
    const send = (target: string, method = 'GET', headers: Record<string, string> = {}): Promise<{ status?: number; body: string }> =>
        new Promise((done, fail) => {
            request(base, { path: target, method, headers }, response => {
                let body = '';
                response.setEncoding('utf8');
                response.on('data', chunk => (body += chunk));
                response.on('end', () => done({ status: response.statusCode, body }));
            }).on('error', fail).end();
        });

    beforeAll(async () => {
        const files = mkdtempSync(join(tmpdir(), 'dashboard-ui-proxy-'));
        // Stands in for the controller, inside the same container: answers with what it was sent.
        writeFileSync(
            join(files, 'upstream.conf'),
            'server { listen 9000; listen [::]:9000; location / { return 200 "$request_method $request_uri $http_x_api_key $http_host"; } }'
        );
        execFileSync('chmod', ['-R', 'a+rX', files]);
        const root = resolve(__dirname, '..');
        container = docker(
            'run', '-d', '-p', '127.0.0.1::8080',
            // A name, not an address: nginx must resolve it at start and need no `resolver`.
            '-e', 'UNIFI_HOST=http://localhost:9000', '-e', 'SECRET_UNIFI_API_KEY=test-key',
            '-v', `${join(root, 'nginx.conf.template')}:/etc/nginx/templates/default.conf.template:ro`,
            '-v', `${join(root, 'docker-entrypoint.d/10-require-unifi-env.sh')}:/docker-entrypoint.d/10-require-unifi-env.sh:ro`,
            '-v', `${join(root, 'node_modules/@radoslavirha/nginx-runtime/conf.d/healthz.conf')}:/etc/nginx/snippets/healthz.conf:ro`,
            '-v', `${join(root, 'node_modules/@radoslavirha/nginx-runtime/conf.d/security-headers.conf')}:/etc/nginx/snippets/security-headers.conf:ro`,
            '-v', `${join(files, 'upstream.conf')}:/etc/nginx/conf.d/upstream.conf:ro`,
            IMAGE
        );
        base = `http://127.0.0.1:${docker('port', container, '8080').split(':').pop()}`;
        for (let i = 0; i < 50; i++) {
            try {
                await fetch(`${base}/healthz`);
                return;
            } catch {
                await new Promise(r => setTimeout(r, 200));
            }
        }
    }, 120_000);

    afterAll(() => {
        if (container) docker('rm', '-f', container);
    });

    it('sends the static-dns path with the server-side key and the host of UNIFI_HOST', async () => {
        expect.assertions(1);
        const response = await send('/proxy/network/v2/api/site/my-Site_1/static-dns', 'GET', { 'X-Api-Key': 'from-the-browser' });
        expect(response).toEqual({
            status: 200,
            body: 'GET /proxy/network/v2/api/site/my-Site_1/static-dns test-key localhost:9000'
        });
    });

    it.each([
        ['a query string', '/proxy/network/v2/api/site/default/static-dns?a=1&b=2'],
        ['dot segments', '/proxy/network/v2/api/x/../site/default/static-dns'],
        ['encoded dot segments', '/proxy/network/v2/api/x/%2e%2e/site/default/static-dns'],
        ['an encoded slash', '/proxy/network/v2/api/site%2Fdefault/static-dns'],
        ['repeated slashes', '/proxy/network//v2/api/site/default//static-dns'],
        ['encoded letters', '/proxy/network/v2/api/site/%64efault/static-dns']
    ])('builds the upstream path itself for a request with %s', async (_, target) => {
        expect.assertions(1);
        const response = await send(target);
        expect(response).toEqual({
            status: 200,
            body: 'GET /proxy/network/v2/api/site/default/static-dns test-key localhost:9000'
        });
    });

    it.each([
        '/proxy/network/v2/api/site/a%20b/static-dns',
        '/proxy/network/v2/api/site/a.b/static-dns',
        '/proxy/network/v2/api/site/a%3Fb/static-dns',
        '/proxy/network/v2/api/site/default/static-dns/1',
        '/proxy/network/v2/api/site/default/other',
        '/proxy/network/'
    ])('answers 404 for %s', async target => {
        expect.assertions(1);
        expect((await send(target)).status).toBe(404);
    });

    it.each(['POST', 'PUT', 'PATCH', 'DELETE'])('refuses %s', async method => {
        expect.assertions(1);
        expect((await send('/proxy/network/v2/api/site/default/static-dns', method)).status).toBe(403);
    });
});
