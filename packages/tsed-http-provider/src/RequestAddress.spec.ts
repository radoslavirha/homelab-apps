import { describe, expect, it } from 'vitest';
import { RequestAddress } from './RequestAddress.js';

describe('RequestAddress', () => {
    describe('url', () => {
        it.each([
            { name: 'joins base URL and path with one slash', config: { baseURL: 'http://api.example.com/v1/', url: '/things' }, expected: 'http://api.example.com/v1/things' },
            { name: 'lets an absolute url win over the base URL', config: { baseURL: 'http://api.example.com', url: 'http://other.example.com/x' }, expected: 'http://other.example.com/x' },
            { name: 'lets a protocol-relative url win over the base URL', config: { baseURL: 'http://api.example.com', url: '//other.example.com/x' }, expected: '//other.example.com/x' },
            { name: 'is the base URL when there is no path', config: { baseURL: 'http://api.example.com', url: '' }, expected: 'http://api.example.com' },
            { name: 'is the bare path when there is no base URL', config: { url: '/things' }, expected: '/things' },
            { name: 'is undefined when the request names no address', config: undefined, expected: undefined },
            { name: 'leaves out the query of the path', config: { baseURL: 'http://api.example.com', url: '/x?token=abc' }, expected: 'http://api.example.com/x' },
            { name: 'leaves out the query of the base URL', config: { baseURL: 'http://api.example.com/x?token=abc' }, expected: 'http://api.example.com/x' },
            { name: 'leaves out the fragment', config: { url: '/x#token=abc' }, expected: '/x' }
        ])('$name', ({ config, expected }) => {
            expect(new RequestAddress(config).url).toBe(expected);
        });
    });

    describe('parameters', () => {
        it('holds the parameters of the path', () => {
            expect(new RequestAddress({ url: '/x?token=abc&page=2' }).parameters).toEqual({ token: 'abc', page: '2' });
        });

        it('holds the parameters of the path and those given separately', () => {
            expect(new RequestAddress({ url: '/x?token=abc', params: { page: 2 } }).parameters).toEqual({ token: 'abc', page: 2 });
        });

        it('makes a list of a name that occurs more than once', () => {
            expect(new RequestAddress({ url: '/x?id=a&id=b', params: { id: ['c', 'd'] } }).parameters).toEqual({ id: ['a', 'b', 'c', 'd'] });
        });

        it('decodes the values, so that a selector finds its name', () => {
            expect(new RequestAddress({ url: '/x?api%5Fkey=a%20b' }).parameters).toEqual({ api_key: 'a b' });
        });

        it('are the given ones when the path has none', () => {
            const params = { page: 2 };

            expect(new RequestAddress({ url: '/x', params }).parameters).toBe(params);
        });

        it('are undefined when the request has none', () => {
            expect(new RequestAddress({ url: '/x' }).parameters).toBeUndefined();
        });
    });
});
