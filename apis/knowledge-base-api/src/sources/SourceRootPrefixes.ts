import type { SourceRoot } from './SourceRoot.enum.js';

/**
 * The roots a source indexes, each by the id prefix that marks it (git: `content/`). A root the
 * source does not have is absent.
 */
export type SourceRootPrefixes = Readonly<Partial<Record<SourceRoot, string>>>;
