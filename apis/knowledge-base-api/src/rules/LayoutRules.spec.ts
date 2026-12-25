import { describe, expect, it } from 'vitest';
import { KnowledgeBaseLayout } from '../models/config/KnowledgeBaseLayout.enum.js';
import { KnowledgeBaseLayoutKind } from '../models/config/KnowledgeBaseLayoutKind.enum.js';
import { LayoutRules } from './LayoutRules.js';

describe('LayoutRules', () => {
    describe('versioned', () => {
        it('is the rule set of a known OKF version', () => {
            expect(LayoutRules.versioned(KnowledgeBaseLayoutKind.Okf, '0.3')).toBe(KnowledgeBaseLayout.OkfV03);
        });

        it.each(['0.4', '', undefined])('is nothing for %s', (version) => {
            expect(LayoutRules.versioned(KnowledgeBaseLayoutKind.Okf, version)).toBeUndefined();
        });

        it('names the newest rule set of a kind', () => {
            expect(LayoutRules.newest(KnowledgeBaseLayoutKind.Okf)).toBe(KnowledgeBaseLayout.OkfV03);
        });
    });

    describe('excludes', () => {
        describe('an OKF bundle', () => {
            it.each([
                'index.md',
                'log.md',
                'metrics/index.md',
                'a/b/c/log.md',
                '.drafts/x.md',
                'metrics/.wip.md',
                'a/.hidden/b/c.md'
            ])('leaves %s out of the bundle', (path) => {
                expect(LayoutRules.excludes(KnowledgeBaseLayout.OkfV03, path)).toBe(true);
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
                expect(LayoutRules.excludes(KnowledgeBaseLayout.OkfV03, path)).toBe(false);
            });
        });

        it.each([
            'index.md',
            'a/b/c/log.md',
            '.drafts/x.md'
        ])('excludes nothing without a layout: keeps %s', (path) => {
            expect(LayoutRules.excludes(undefined, path)).toBe(false);
        });
    });
});
