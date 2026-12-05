/** File names OKF v0.3 reserves at every level of a bundle (§3.1): never concepts, whatever their frontmatter. */
export const OKF_RESERVED_FILES: readonly string[] = ['index.md', 'log.md'];

/**
 * The OKF v0.3 consumer rules on paths, for a knowledge base with `okf: true`. The bundle root is
 * the KB's content root.
 *
 * Only paths are decided here. A file without `type` (§3.2: not a concept) is still indexed, and
 * every other OKF rule comes from the KB's own schemas.
 */
export class OkfBundle {
    /**
     * Whether a path, relative to the bundle root, is outside what OKF reads as content: a reserved
     * file name (`index.md`, `log.md`) at any level (§3.1), or a file or folder whose name starts
     * with `.` (§3.2: not part of the bundle).
     */
    public static excludes(relative: string): boolean {
        const segments = relative.split('/');
        const name = segments[segments.length - 1];

        return OKF_RESERVED_FILES.includes(name) || segments.some((segment) => segment.startsWith('.'));
    }
}
