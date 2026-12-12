import { CommonUtils } from '@radoslavirha/utils';
import { KnowledgeBaseLayout } from '../models/config/KnowledgeBaseLayout.enum.js';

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
