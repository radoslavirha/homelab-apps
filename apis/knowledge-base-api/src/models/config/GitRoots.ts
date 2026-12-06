import { CommonUtils } from '@radoslavirha/utils';
import type { z } from 'zod';
import type { SourceLocation } from '../../sources/SourceLocation.js';
import { SourceRoot } from '../../sources/SourceRoot.enum.js';
import type { SourceRootPrefixes } from '../../sources/SourceRootPrefixes.js';

/** The fields of `git` that say which parts of a repository are indexed. */
export interface GitRootsConfig {
    readonly contentRoot: string;
    readonly mirrorRoot?: string;
}

/**
 * Which path prefixes of a git knowledge base are indexed, and the config rules on its roots:
 * `contentRoot` and, when set, `mirrorRoot`. Nothing else in the repository is indexed.
 */
export class GitRoots {
    /** The roots that are configured, by prefix: the content root, and the mirror root when set. */
    public static roots(git: GitRootsConfig): SourceRootPrefixes {
        return CommonUtils.isUndefined(git.mirrorRoot)
            ? { [SourceRoot.Content]: git.contentRoot }
            : { [SourceRoot.Content]: git.contentRoot, [SourceRoot.Mirror]: git.mirrorRoot };
    }

    /** The path prefixes a file must be under to be indexed, before `exclude` and `extensions`. */
    public static prefixes(git: GitRootsConfig): readonly string[] {
        return CommonUtils.isUndefined(git.mirrorRoot) ? [git.contentRoot] : [git.contentRoot, git.mirrorRoot];
    }

    /**
     * Which root `path` lies under, or `null` when it is under neither. The roots never overlap
     * (see {@link check}), so at most one matches.
     */
    public static locate(git: GitRootsConfig, path: string): SourceLocation | null {
        if (path.startsWith(git.contentRoot)) {
            return { root: SourceRoot.Content, relative: path.slice(git.contentRoot.length) };
        }

        if (CommonUtils.notUndefined(git.mirrorRoot) && path.startsWith(git.mirrorRoot)) {
            return { root: SourceRoot.Mirror, relative: path.slice(git.mirrorRoot.length) };
        }

        return null;
    }

    /** Neither root may lie inside the other. */
    public static check(git: Partial<GitRootsConfig>, context: z.RefinementCtx): void {
        if (CommonUtils.isUndefined(git.mirrorRoot) || CommonUtils.isUndefined(git.contentRoot)) {
            return;
        }

        if (git.mirrorRoot.startsWith(git.contentRoot) || git.contentRoot.startsWith(git.mirrorRoot)) {
            context.addIssue({ code: 'custom', path: ['mirrorRoot'], message: 'contentRoot and mirrorRoot may not lie inside one another.' });
        }
    }
}
