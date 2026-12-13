import { describe, expect, it } from 'vitest';
import { ExternalUrl } from './ExternalUrl.js';

const externalUrl = new ExternalUrl();

describe('ExternalUrl', () => {
    describe('label', () => {
        it.each([
            ['https://github.com/jdoe/kb/blob/main/src/a.ts#L10', 'kb/a.ts'],
            ['https://github.com/jdoe/kb/pull/12', 'kb/12'],
            ['https://github.com/jdoe/kb/commit/0123456789abcdef', 'kb@0123456'],
            ['https://github.com/jdoe/kb/', 'kb'],
            ['https://github.com/jdoe', 'github.com/jdoe'],
            ['http://example.test:8080/docs/a%20page?x=1', 'example.test:8080/a page'],
            ['//example.test/docs/', 'example.test/docs'],
            ['https://example.test', 'example.test'],
            ['https://example.test/100%', 'example.test/100%'],
            ['mailto:jdoe@example.test', 'mailto:jdoe@example.test'],
            ['obsidian://open?file=a', 'obsidian://open?file=a'],
            ['https://', 'https://']
        ])('names %s %s', (url, label) => {
            expect(externalUrl.label(url)).toBe(label);
        });
    });

    describe('openable', () => {
        it.each([
            ['https://example.test', true],
            ['HTTP://example.test', true],
            ['//example.test', true],
            ['mailto:jdoe@example.test', true],
            ['javascript:alert(1)', false],
            ['file:///etc/hosts', false],
            ['obsidian://open', false]
        ])('%s: %s', (url, openable) => {
            expect(externalUrl.openable(url)).toBe(openable);
        });
    });
});
