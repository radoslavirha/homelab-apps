import { CommonUtils } from '@radoslavirha/utils';
import type { z } from 'zod';

/** The fields of `git` that say which parts of a repository are indexed. */
export interface GitRootsConfig {
    readonly contentRoot?: string;
    readonly mirrorRoot?: string;
    readonly include: readonly string[];
}

/**
 * Which path prefixes of a git knowledge base are indexed, and the config rules on its roots.
 *
 * With `contentRoot` set, the prefixes are `contentRoot` and `mirrorRoot`; `include` is ignored.
 * Without it, they are `include`, as before roots existed.
 */
export class GitRoots {
    /** The path prefixes a file must be under to be indexed, before `exclude` and `extensions`. */
    public static prefixes(git: GitRootsConfig): readonly string[] {
        if (CommonUtils.isUndefined(git.contentRoot)) {
            return git.include;
        }

        return CommonUtils.isUndefined(git.mirrorRoot) ? [git.contentRoot] : [git.contentRoot, git.mirrorRoot];
    }

    /** A mirror root needs a content root, and neither may lie inside the other. */
    public static check(git: GitRootsConfig, context: z.RefinementCtx): void {
        if (CommonUtils.isUndefined(git.mirrorRoot)) {
            return;
        }

        if (CommonUtils.isUndefined(git.contentRoot)) {
            context.addIssue({ code: 'custom', path: ['mirrorRoot'], message: 'mirrorRoot needs contentRoot.' });
        } else if (git.mirrorRoot.startsWith(git.contentRoot) || git.contentRoot.startsWith(git.mirrorRoot)) {
            context.addIssue({ code: 'custom', path: ['mirrorRoot'], message: 'contentRoot and mirrorRoot may not lie inside one another.' });
        }
    }
}
