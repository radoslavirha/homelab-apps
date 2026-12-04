import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { GitRoot } from './GitRoot.enum.js';
import { GitRoots, type GitRootsConfig } from './GitRoots.js';

const INCLUDE = ['raw/', 'work/', 'mirror/'];

/** The messages `check` reports for one config, run through a schema the way the config schema runs it. */
const messages = (git: GitRootsConfig): string[] => {
    const result = z.custom<GitRootsConfig>().superRefine((value, context) => GitRoots.check(value, context)).safeParse(git);

    return result.success ? [] : result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
};

describe('GitRoots', () => {
    describe('prefixes', () => {
        it('is include when no content root is set', () => {
            expect(GitRoots.prefixes({ include: INCLUDE })).toEqual(INCLUDE);
        });

        it('is the content root alone, ignoring include, when no mirror root is set', () => {
            expect(GitRoots.prefixes({ contentRoot: 'content/', include: INCLUDE })).toEqual(['content/']);
        });

        it('is the content root and the mirror root when both are set', () => {
            expect(GitRoots.prefixes({ contentRoot: 'content/', mirrorRoot: 'mirror/', include: INCLUDE })).toEqual(['content/', 'mirror/']);
        });
    });

    describe('locate', () => {
        const git: GitRootsConfig = { contentRoot: 'docs/content/', mirrorRoot: 'generated/mirror/', include: INCLUDE };

        it('names the root a path is under and the path inside it', () => {
            expect(GitRoots.locate(git, 'docs/content/users/jdoe/a/b.md')).toEqual({ root: GitRoot.Content, relative: 'users/jdoe/a/b.md' });
            expect(GitRoots.locate(git, 'generated/mirror/homelab/a.md')).toEqual({ root: GitRoot.Mirror, relative: 'homelab/a.md' });
        });

        it('is null outside both roots, for a folder sharing only a name prefix, and in a KB without a content root', () => {
            expect(GitRoots.locate(git, 'README.md')).toBeNull();
            expect(GitRoots.locate(git, 'docs/contents/a.md')).toBeNull();
            expect(GitRoots.locate({ include: INCLUDE }, 'raw/a.md')).toBeNull();
        });
    });

    describe('check', () => {
        it('accepts no roots, a content root alone, and two separate roots', () => {
            expect(messages({ include: INCLUDE })).toEqual([]);
            expect(messages({ contentRoot: 'content/', include: INCLUDE })).toEqual([]);
            expect(messages({ contentRoot: 'content/', mirrorRoot: 'mirror/', include: INCLUDE })).toEqual([]);
        });

        it('refuses a mirror root without a content root', () => {
            expect(messages({ mirrorRoot: 'mirror/', include: INCLUDE })).toEqual(['mirrorRoot: mirrorRoot needs contentRoot.']);
        });

        it.each([
            ['content/', 'content/mirror/'],
            ['docs/content/', 'docs/'],
            ['content/', 'content/']
        ])('refuses roots inside one another: %s and %s', (contentRoot, mirrorRoot) => {
            expect(messages({ contentRoot, mirrorRoot, include: INCLUDE })).toEqual(['mirrorRoot: contentRoot and mirrorRoot may not lie inside one another.']);
        });

        it('accepts roots that share only a name prefix', () => {
            expect(messages({ contentRoot: 'content/', mirrorRoot: 'contents/', include: INCLUDE })).toEqual([]);
        });
    });
});
