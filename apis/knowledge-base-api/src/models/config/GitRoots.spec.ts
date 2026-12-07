import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { SourceRoot } from '../../sources/SourceRoot.enum.js';
import { GitRoots, type GitRootsConfig } from './GitRoots.js';

/** The messages `check` reports for one config, run through a schema the way the config schema runs it. */
const messages = (git: Partial<GitRootsConfig>): string[] => {
    const result = z.custom<Partial<GitRootsConfig>>().superRefine((value, context) => GitRoots.check(value, context)).safeParse(git);

    return result.success ? [] : result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`);
};

describe('GitRoots', () => {
    describe('prefixes', () => {
        it('is the content root alone when no mirror root is set', () => {
            expect(GitRoots.prefixes({ contentRoot: 'content/' })).toEqual(['content/']);
        });

        it('is the content root and the mirror root when both are set', () => {
            expect(GitRoots.prefixes({ contentRoot: 'content/', mirrorRoot: 'mirror/' })).toEqual(['content/', 'mirror/']);
        });
    });

    describe('locate', () => {
        const git: GitRootsConfig = { contentRoot: 'docs/content/', mirrorRoot: 'generated/mirror/' };

        it('names the root a path is under and the path inside it', () => {
            expect(GitRoots.locate(git, 'docs/content/users/jdoe/a/b.md')).toEqual({ root: SourceRoot.Content, relative: 'users/jdoe/a/b.md' });
            expect(GitRoots.locate(git, 'generated/mirror/homelab/a.md')).toEqual({ root: SourceRoot.Mirror, relative: 'homelab/a.md' });
        });

        it('is null outside both roots and for a folder sharing only a name prefix', () => {
            expect(GitRoots.locate(git, 'README.md')).toBeNull();
            expect(GitRoots.locate(git, 'docs/contents/a.md')).toBeNull();
        });
    });

    describe('check', () => {
        it('accepts a content root alone and two separate roots', () => {
            expect(messages({ contentRoot: 'content/' })).toEqual([]);
            expect(messages({ contentRoot: 'content/', mirrorRoot: 'mirror/' })).toEqual([]);
        });

        it.each([
            ['content/', 'content/mirror/'],
            ['docs/content/', 'docs/'],
            ['content/', 'content/']
        ])('refuses roots inside one another: %s and %s', (contentRoot, mirrorRoot) => {
            expect(messages({ contentRoot, mirrorRoot })).toEqual(['mirrorRoot: contentRoot and mirrorRoot may not lie inside one another.']);
        });

        it('accepts roots that share only a name prefix', () => {
            expect(messages({ contentRoot: 'content/', mirrorRoot: 'contents/' })).toEqual([]);
        });
    });
});
