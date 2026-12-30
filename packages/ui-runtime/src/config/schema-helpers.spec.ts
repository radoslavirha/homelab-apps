import { describe, expect, it } from 'vitest';
import { absolutePath, httpUrl, stripTrailingSlash } from './schema-helpers.js';

const messagesOf = (result: ReturnType<ReturnType<typeof httpUrl>['safeParse']>): string[] | undefined =>
    result.error?.issues.map(issue => issue.message);

describe('httpUrl', () => {
    it.each([
        'https://api.example.com',
        'http://localhost:4002/api?x=1#part',
        'https://api.example.com/users/@jdoe'
    ])('accepts %s', value => {
        expect(httpUrl().parse(value)).toBe(value);
    });

    it.each(['', 'localhost:4002', 'ftp://api.example.com', '/api'])('refuses "%s", which is no http address', value => {
        expect(messagesOf(httpUrl().safeParse(value))).toEqual(['Invalid URL']);
    });

    it.each(['https://jdoe:pass@api.example.com', 'https://jdoe@api.example.com', 'https://:pass@api.example.com'])(
        'refuses %s, to which a browser sends no request',
        value => {
            expect(messagesOf(httpUrl().safeParse(value))).toEqual(['must not contain a user name or a password']);
        }
    );
});

describe('absolutePath', () => {
    it.each(['/', '/qr-manager', '/apps/qr-manager/'])('accepts %s', value => {
        expect(absolutePath().parse(value)).toBe(value);
    });

    it.each(['', 'qr-manager'])('refuses "%s", which is not absolute', value => {
        expect(absolutePath().safeParse(value).success).toBe(false);
    });

    it.each(['//example.com', '//', '/\\example.com'])('refuses %s, which names a host', value => {
        expect(messagesOf(absolutePath().safeParse(value))).toEqual(['must start with a single "/"']);
    });
});

describe('stripTrailingSlash', () => {
    it.each([
        ['https://api.example.com///', 'https://api.example.com'],
        ['https://api.example.com/v1', 'https://api.example.com/v1']
    ])('turns %s into %s', (value, expected) => {
        expect(stripTrailingSlash(value)).toBe(expected);
    });
});
