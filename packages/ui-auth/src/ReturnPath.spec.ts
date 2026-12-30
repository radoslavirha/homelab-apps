import { afterEach, describe, expect, it } from 'vitest';
import { ReturnPath } from './ReturnPath.js';

const REDIRECT_URI = 'https://app.example.com/base/callback';

afterEach(() => {
    window.history.replaceState(null, '', '/');
});

describe('ReturnPath', () => {
    describe('ofThisPage', () => {
        it('is the whole address after the host', () => {
            window.history.replaceState(null, '', '/admin?active=true#part');

            expect(ReturnPath.ofThisPage()).toBe('/admin?active=true#part');
        });
    });

    describe('fromState', () => {
        it.each(['/', '/admin', '/admin?active=true#part', '/base/callbacks/1'])('is %s when the request stored it', returnTo => {
            expect(ReturnPath.fromState({ returnTo }, REDIRECT_URI)).toBe(returnTo);
        });

        it.each([
            ['nothing was stored', undefined],
            ['the state is null', null],
            ['the state has no path', {}],
            ['the path is no text', { returnTo: 7 }],
            ['the path is not absolute', { returnTo: 'admin' }],
            ['the path is an address', { returnTo: 'https://example.com/x' }],
            ['the path names a host', { returnTo: '//example.com/x' }],
            ['the path is the callback route', { returnTo: '/base/callback/?code=abc&state=xyz' }]
        ])('is undefined when %s', (_, state) => {
            expect(ReturnPath.fromState(state, REDIRECT_URI)).toBeUndefined();
        });
    });

    describe('toRoute', () => {
        it.each([
            ['/base/admin?active=true#part', '/base', '/admin?active=true#part'],
            ['/base/admin', '/base/', '/admin'],
            ['/base', '/base', '/'],
            ['/base?active=true', '/base', '/?active=true'],
            ['/base-two/admin', '/base', '/base-two/admin'],
            ['/admin', '/base', '/admin'],
            ['/admin', '/', '/admin']
        ])('turns %s with the base path %s into %s', (returnTo, basePath, route) => {
            expect(ReturnPath.toRoute(returnTo, basePath)).toBe(route);
        });

        it.each(['/base//example.com/x', '/base/\\example.com/x'])('is undefined for %s, which is no page of this site', returnTo => {
            expect(ReturnPath.toRoute(returnTo, '/base')).toBeUndefined();
        });
    });
});
