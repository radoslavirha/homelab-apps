// @vitest-environment node
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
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

/** How a script policy names the one script that is written into the page. */
const themeScriptHash = (): string => {
    const [, script] = /<script>([^]*?)<\/script>/.exec(readFileSync(join(root, 'index.html'), 'utf8')) ?? [];
    if (script === undefined) throw new Error('index.html has no script written into the page');
    return `'sha256-${createHash('sha256').update(script).digest('base64')}'`;
};

describe('the script policy', () => {
    it.each(['nginx.conf', 'nginx.conf.template'])('lets the theme script of index.html run in %s', file => {
        expect(readFileSync(join(root, file), 'utf8')).toContain(`"script-src 'self' ${themeScriptHash()}; `);
    });
});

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
            '-v', `${join(root, 'node_modules/@radoslavirha/nginx-runtime/docker-entrypoint.d/10-normalize-base-path.envsh')}:/docker-entrypoint.d/10-normalize-base-path.envsh:ro`,
            '-v', `${join(root, 'node_modules/@radoslavirha/nginx-runtime/conf.d/healthz.conf')}:/etc/nginx/snippets/healthz.conf:ro`,
            '-v', `${join(root, 'node_modules/@radoslavirha/nginx-runtime/conf.d/security-headers.conf')}:/etc/nginx/snippets/security-headers.conf:ro`,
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
        // Two headers, which fetch joins with a comma: the shared policy and the one of this UI.
        expect(response.headers.get('content-security-policy'))
            .toBe(`frame-ancestors 'none', script-src 'self' ${themeScriptHash()}; object-src 'none'; base-uri 'self'`);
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
            '-v', `${join(root, 'node_modules/@radoslavirha/nginx-runtime/docker-entrypoint.d/10-normalize-base-path.envsh')}:/docker-entrypoint.d/10-normalize-base-path.envsh:ro`,
            '-v', `${join(root, 'node_modules/@radoslavirha/nginx-runtime/conf.d/healthz.conf')}:/etc/nginx/snippets/healthz.conf:ro`,
            '-v', `${join(root, 'node_modules/@radoslavirha/nginx-runtime/conf.d/security-headers.conf')}:/etc/nginx/snippets/security-headers.conf:ro`,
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
