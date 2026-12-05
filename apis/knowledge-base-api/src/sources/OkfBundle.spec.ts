import { describe, expect, it } from 'vitest';
import { OkfBundle } from './OkfBundle.js';

describe('OkfBundle', () => {
    describe('excludes', () => {
        it.each([
            'index.md',
            'log.md',
            'metrics/index.md',
            'a/b/c/log.md',
            '.drafts/x.md',
            'metrics/.wip.md',
            'a/.hidden/b/c.md'
        ])('leaves %s out of the bundle', (path) => {
            expect(OkfBundle.excludes(path)).toBe(true);
        });

        it.each([
            'README.md',
            'metrics/gross-margin.md',
            'index/x.md',
            'log/2026.md',
            'my-index.md',
            'metrics/index.md.md',
            'Index.md'
        ])('keeps %s in the bundle', (path) => {
            expect(OkfBundle.excludes(path)).toBe(false);
        });
    });
});
