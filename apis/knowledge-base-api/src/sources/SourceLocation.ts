import type { SourceRoot } from './SourceRoot.enum.js';

/** Which root a document lies under, and its path inside that root. */
export interface SourceLocation {
    readonly root: SourceRoot;
    /** The id with the root's prefix removed, e.g. `users/jdoe/a.md`. */
    readonly relative: string;
}
