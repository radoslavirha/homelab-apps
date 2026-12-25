import { describe, expect, it } from 'vitest';
import { AppliesTo } from './AppliesTo.js';

describe('AppliesTo', () => {
    it('matches every document when empty', () => {
        const scope = AppliesTo.compile([], []);

        expect(scope.matches('a')).toBe(true);
        expect(scope.matches('specs/auth/spec')).toBe(true);
    });

    it('matches a positive glob and no negated one', () => {
        const scope = AppliesTo.compile(['specs/**', 'notes/*', '!**/index'], []);

        expect(scope.matches('specs/auth/spec')).toBe(true);
        expect(scope.matches('notes/a')).toBe(true);
        expect(scope.matches('notes/deep/a')).toBe(false);
        expect(scope.matches('specs/index')).toBe(false);
        expect(scope.matches('other/a')).toBe(false);
    });

    it('gains an implicit ** when it has only negated globs', () => {
        const scope = AppliesTo.compile(['!drafts/**'], []);

        expect(scope.matches('notes/a')).toBe(true);
        expect(scope.matches('drafts/a')).toBe(false);
    });

    it('reports a glob that does not compile and lets it match nothing, never widening the scope', () => {
        const problems: string[] = [];
        const scope = AppliesTo.compile(['notes/[draft', '', '!{a,b'], problems);

        expect(problems).toEqual([
            expect.stringMatching(/^appliesTo glob "notes\/\[draft" does not compile: /),
            expect.stringMatching(/^appliesTo glob "" does not compile: /),
            expect.stringMatching(/^appliesTo glob "!\{a,b" does not compile: /)
        ]);
        // Its positive globs all broke: in scope of nothing, rather than of everything.
        expect(scope.matches('notes/draft')).toBe(false);
        expect(scope.matches('a')).toBe(false);
    });
});
