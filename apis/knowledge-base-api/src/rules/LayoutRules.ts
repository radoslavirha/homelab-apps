import { CommonUtils } from '@radoslavirha/utils';
import { KnowledgeBaseLayout } from '../models/config/KnowledgeBaseLayout.enum.js';
import { KnowledgeBaseLayoutKind } from '../models/config/KnowledgeBaseLayoutKind.enum.js';

/**
 * The path rules of a knowledge base's `layout`, applied by the generic layer to paths inside the
 * content root. No source applies them itself, so none can forget to.
 *
 * Only paths are decided here. A file without `type` (OKF v0.3 §3.2: not a concept) is still
 * indexed, and every other OKF rule comes from the KB's own schemas.
 */
export class LayoutRules {
    /** File names OKF v0.3 reserves at every level of a bundle (§3.1): never concepts, whatever their frontmatter. */
    private static readonly OKF_RESERVED_FILES: readonly string[] = ['index.md', 'log.md'];

    /** The rule sets of each layout kind, by the version its content declares; oldest first. */
    private static readonly VERSIONS: Readonly<Record<KnowledgeBaseLayoutKind, ReadonlyMap<string, KnowledgeBaseLayout>>> = {
        [KnowledgeBaseLayoutKind.Okf]: new Map([['0.3', KnowledgeBaseLayout.OkfV03]])
    };

    /** The rule set of `kind` at `version`; `undefined` for a version with no rules of its own. */
    public static versioned(kind: KnowledgeBaseLayoutKind, version: string | undefined): KnowledgeBaseLayout | undefined {
        return CommonUtils.isUndefined(version) ? undefined : LayoutRules.VERSIONS[kind].get(version);
    }

    /** The newest rule set of `kind`. */
    public static newest(kind: KnowledgeBaseLayoutKind): KnowledgeBaseLayout {
        return [...LayoutRules.VERSIONS[kind].values()].at(-1)!;
    }

    /**
     * Whether `layout` leaves a path, relative to the content root, out of the content. No layout
     * excludes nothing. `OKF_V0_3`: a reserved file name (`index.md`, `log.md`) at any level (§3.1), or a
     * file or folder whose name starts with `.` (§3.2: not part of the bundle).
     */
    public static excludes(layout: KnowledgeBaseLayout | undefined, relative: string): boolean {
        if (CommonUtils.isUndefined(layout)) {
            return false;
        }

        switch (layout) {
            case KnowledgeBaseLayout.OkfV03:
                return LayoutRules.excludesFromOkf(relative);
        }
    }

    private static excludesFromOkf(relative: string): boolean {
        const segments = relative.split('/');
        const name = segments[segments.length - 1];

        return LayoutRules.OKF_RESERVED_FILES.includes(name) || segments.some((segment) => segment.startsWith('.'));
    }
}
