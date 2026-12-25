// @vitest-environment node
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const IMAGE = 'nginx:1.31-alpine';
const root = resolve(__dirname, '..');
let container = '';
let base = '';

// stderr is piped, not inherited, so `docker run` pulling the image does not print its progress
// into the test output. A failing command still reports it, in the thrown error's message.
const docker = (...args: string[]): string => execFileSync('docker', args, { stdio: 'pipe' }).toString().trim();

describe('nginx.conf.template with the image default NGINX_BASE_PATH=/', () => {
    beforeAll(async () => {
        const html = mkdtempSync(join(tmpdir(), 'kb-ui-html-'));
        writeFileSync(join(html, 'index.html'), '<!doctype html><html><head><title>x</title></head><body></body></html>');
        mkdirSync(join(html, 'assets'));
        writeFileSync(join(html, 'assets', 'index-n3w.js'), 'export {};');
        writeFileSync(join(html, 'config.json'), '{"apiBaseURL":"http://api"}');
        execFileSync('chmod', ['-R', 'a+rX', html]);
        container = docker(
            'run', '-d', '-p', '127.0.0.1::8080',
            '-e', 'NGINX_BASE_PATH=/',
            '-v', `${join(root, 'nginx.conf.template')}:/etc/nginx/templates/default.conf.template:ro`,
            '-v', `${join(root, 'docker-entrypoint.d/10-normalize-base-path.envsh')}:/docker-entrypoint.d/10-normalize-base-path.envsh:ro`,
            '-v', `${resolve(root, '../../packages/nginx-runtime/conf.d/healthz.conf')}:/etc/nginx/snippets/healthz.conf:ro`,
            '-v', `${resolve(root, '../../packages/nginx-runtime/conf.d/security-headers.conf')}:/etc/nginx/snippets/security-headers.conf:ro`,
            '-v', `${html}:/usr/share/nginx/html:ro`,
            IMAGE
        );
        const port = docker('port', container, '8080').split(':').pop();
        base = `http://127.0.0.1:${port}`;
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

    it('serves config.json', async () => {
        const response = await fetch(`${base}/config.json`);
        expect(response.status).toBe(200);
        expect(await response.json()).toEqual({ apiBaseURL: 'http://api' });
    });

    it('serves the SPA at / instead of redirecting', async () => {
        const response = await fetch(`${base}/`, { redirect: 'manual' });
        expect(response.status).toBe(200);
    });

    it('injects a usable <base href> on a deep route', async () => {
        const response = await fetch(`${base}/graph/abc`);
        expect(response.status).toBe(200);
        expect(await response.text()).toContain('<base href="/">');
    });

    it('answers 404 for a missing hashed asset instead of serving index.html as JavaScript', async () => {
        const response = await fetch(`${base}/assets/index-0ld4a5h.js`);
        expect(response.status).toBe(404);
        expect(await response.text()).not.toContain('<title>x</title>');
    });

    it('never marks the 404 for a missing hashed asset immutable, so a rollout race is not cached for a year', async () => {
        expect.assertions(2);
        const response = await fetch(`${base}/assets/index-0ld4a5h.js`);
        expect(response.status).toBe(404);
        expect(response.headers.get('cache-control') ?? '').not.toMatch(/immutable|max-age/);
    });

    it('serves an existing hashed asset as immutable', async () => {
        expect.assertions(2);
        const response = await fetch(`${base}/assets/index-n3w.js`);
        expect(response.status).toBe(200);
        expect(response.headers.get('cache-control')).toMatch(/immutable/);
    });

    it('redirects a slashless directory to a relative Location, not the container scheme and port', async () => {
        const response = await fetch(`${base}/assets`, { redirect: 'manual' });
        expect(response.status).toBe(301);
        expect(response.headers.get('location')).toBe('/assets/');
    });

    it('stops browsers from caching index.html across a deploy', async () => {
        const response = await fetch(`${base}/graph`);
        expect(response.headers.get('cache-control')).toMatch(/no-cache|no-store/);
    });

    it.each([
        { name: 'the page', path: '/', status: 200, cacheControl: 'no-cache' },
        { name: 'a client-side route', path: '/graph', status: 200, cacheControl: 'no-cache' },
        { name: 'config.json', path: '/config.json', status: 200, cacheControl: 'no-store, no-cache, must-revalidate' },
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

describe('nginx.conf.template with a sub-path NGINX_BASE_PATH', () => {
    let subContainer = '';
    let subBase = '';

    beforeAll(async () => {
        const html = mkdtempSync(join(tmpdir(), 'kb-ui-html-'));
        writeFileSync(join(html, 'index.html'), '<!doctype html><html><head><title>x</title></head><body></body></html>');
        execFileSync('chmod', ['-R', 'a+rX', html]);
        subContainer = docker(
            'run', '-d', '-p', '127.0.0.1::8080',
            '-e', 'NGINX_BASE_PATH=/knowledge-base',
            '-v', `${join(root, 'nginx.conf.template')}:/etc/nginx/templates/default.conf.template:ro`,
            '-v', `${join(root, 'docker-entrypoint.d/10-normalize-base-path.envsh')}:/docker-entrypoint.d/10-normalize-base-path.envsh:ro`,
            '-v', `${resolve(root, '../../packages/nginx-runtime/conf.d/healthz.conf')}:/etc/nginx/snippets/healthz.conf:ro`,
            '-v', `${resolve(root, '../../packages/nginx-runtime/conf.d/security-headers.conf')}:/etc/nginx/snippets/security-headers.conf:ro`,
            '-v', `${html}:/usr/share/nginx/html:ro`,
            IMAGE
        );
        subBase = `http://127.0.0.1:${docker('port', subContainer, '8080').split(':').pop()}`;
        for (let i = 0; i < 50; i++) {
            try {
                await fetch(`${subBase}/healthz`);
                return;
            } catch {
                await new Promise(r => setTimeout(r, 200));
            }
        }
    }, 120_000);

    afterAll(() => {
        if (subContainer) docker('rm', '-f', subContainer);
    });

    it('redirects the slashless base path to a relative Location, so the browser keeps its own scheme and port', async () => {
        const response = await fetch(`${subBase}/knowledge-base`, { redirect: 'manual' });
        expect(response.status).toBe(301);
        expect(response.headers.get('location')).toBe('/knowledge-base/');
    });
});

describe('the API proxy of API_UPSTREAM and API_KEY_FILE', () => {
    const containers: string[] = [];
    let files = '';
    let subPath = '';
    let rootPath = '';
    let withoutProxy = '';

    const mounts = (): string[] => [
        '-v', `${join(root, 'nginx.conf.template')}:/etc/nginx/templates/default.conf.template:ro`,
        '-v', `${join(root, 'docker-entrypoint.d/10-normalize-base-path.envsh')}:/docker-entrypoint.d/10-normalize-base-path.envsh:ro`,
        '-v', `${join(root, 'docker-entrypoint.d/11-api-proxy.sh')}:/docker-entrypoint.d/11-api-proxy.sh:ro`,
        '-v', `${resolve(root, '../../packages/nginx-runtime/conf.d/healthz.conf')}:/etc/nginx/snippets/healthz.conf:ro`,
        '-v', `${resolve(root, '../../packages/nginx-runtime/conf.d/security-headers.conf')}:/etc/nginx/snippets/security-headers.conf:ro`,
        '-v', `${join(files, 'html')}:/usr/share/nginx/html:ro`,
        '-v', `${join(files, 'upstream.conf')}:/etc/nginx/conf.d/upstream.conf:ro`,
        '-v', `${join(files, 'kb_ui')}:/run/secrets/kb_ui:ro`,
        '-v', `${join(files, 'kb_empty')}:/run/secrets/kb_empty:ro`
    ];

    const start = async (...env: string[]): Promise<string> => {
        const id = docker('run', '-d', '-p', '127.0.0.1::8080', ...env.flatMap(e => ['-e', e]), ...mounts(), IMAGE);
        containers.push(id);
        const url = `http://127.0.0.1:${docker('port', id, '8080').split(':').pop()}`;
        for (let i = 0; i < 50; i++) {
            try {
                await fetch(`${url}/healthz`);
                break;
            } catch {
                await new Promise(r => setTimeout(r, 200));
            }
        }
        return url;
    };

    beforeAll(async () => {
        files = mkdtempSync(join(tmpdir(), 'kb-ui-proxy-'));
        mkdirSync(join(files, 'html'));
        writeFileSync(join(files, 'html', 'index.html'), '<!doctype html><html><head><title>x</title></head><body></body></html>');
        // Stands in for knowledge-base-api, inside the same container: answers with what it was sent.
        writeFileSync(
            join(files, 'upstream.conf'),
            'server { listen 127.0.0.1:9000; location / { return 200 "$request_method $request_uri $http_authorization"; } }'
        );
        writeFileSync(join(files, 'kb_ui'), '  test-key\n');
        writeFileSync(join(files, 'kb_empty'), '\n');
        execFileSync('chmod', ['-R', 'a+rX', files]);

        const key = 'API_KEY_FILE=/run/secrets/kb_ui';
        subPath = await start('NGINX_BASE_PATH=/knowledge-base', 'API_UPSTREAM=http://127.0.0.1:9000/kb/', key);
        rootPath = await start('NGINX_BASE_PATH=/', 'API_UPSTREAM=http://127.0.0.1:9000', key);
        withoutProxy = await start('NGINX_BASE_PATH=/');
    }, 120_000);

    afterAll(() => {
        if (containers.length) docker('rm', '-f', ...containers);
    });

    it('strips the prefix and replaces the Authorization of the browser with the key', async () => {
        expect.assertions(2);
        const response = await fetch(`${subPath}/knowledge-base/api/documents?id=a%2Fb.md&kb=development`, {
            headers: { Authorization: 'Bearer from-the-browser' }
        });
        expect(response.status).toBe(200);
        expect(await response.text()).toBe('GET /kb/documents?id=a%2Fb.md&kb=development Bearer test-key');
    });

    it('proxies <base>api/ when the app is mounted at /', async () => {
        expect.assertions(1);
        const response = await fetch(`${rootPath}/api/documents/graph`);
        expect(await response.text()).toBe('GET /documents/graph Bearer test-key');
    });

    it.each(['POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'])('refuses %s', async method => {
        expect.assertions(1);
        const response = await fetch(`${subPath}/knowledge-base/api/documents`, { method });
        expect(response.status).toBe(403);
    });

    it('proxies nothing when neither variable is set', async () => {
        expect.assertions(1);
        const response = await fetch(`${withoutProxy}/api/knowledge-bases`);
        expect(await response.text()).toContain('<title>x</title>');
    });

    it.each([
        { name: 'only API_UPSTREAM is set', env: ['API_UPSTREAM=http://127.0.0.1:9000'] },
        { name: 'only API_KEY_FILE is set', env: ['API_KEY_FILE=/run/secrets/kb_ui'] },
        { name: 'the key file is empty', env: ['API_UPSTREAM=http://127.0.0.1:9000', 'API_KEY_FILE=/run/secrets/kb_empty'] },
        { name: 'the key file is missing', env: ['API_UPSTREAM=http://127.0.0.1:9000', 'API_KEY_FILE=/run/secrets/none'] }
    ])('does not start when $name', ({ env }) => {
        expect.assertions(3);
        // A container that starts anyway is stopped by the timeout, and its exit status is not 1.
        const run = spawnSync('docker', ['run', '--rm', ...env.flatMap(e => ['-e', e]), ...mounts(), IMAGE], {
            encoding: 'utf8',
            timeout: 30_000
        });
        expect(run.status).toBe(1);
        expect(run.stderr).toContain('[knowledge-base-ui] FATAL');
        expect(`${run.stdout}${run.stderr}`).not.toContain('test-key');
    }, 60_000);
});
