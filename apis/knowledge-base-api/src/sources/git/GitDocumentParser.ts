import { type BaseLogger, Logger } from '@radoslavirha/tsed-logger';
import { CommonUtils, StringUtils } from '@radoslavirha/utils';
import { Inject, ProviderScope, Scope, Service } from '@tsed/di';
import type { GitHubRepositoryDTO } from '../../endpoints/github/dto/GitHubRepositoryDTO.js';
import { ChunkingMode } from '../../models/ChunkingMode.enum.js';
import { GitRoot } from '../../models/config/GitRoot.enum.js';
import { GitRoots, type GitRootsConfig } from '../../models/config/GitRoots.js';
import { FrontmatterService } from '../../services/FrontmatterService.js';
import { MarkdownChunkerService } from '../../services/MarkdownChunkerService.js';
import type { SourceDocument } from '../SourceDocument.js';

/** File name of a generated docs history: one H2 per commit, one chunk per H2. */
const HISTORY_FILE = '_history.md';

/**
 * Turns one file of a git knowledge base into a {@link SourceDocument}.
 *
 * - `metadata` is the frontmatter, exactly as written.
 * - `computed` is what the path says about where the document sits in this KB, kept apart from
 *   `metadata` so a frontmatter `area` is never overwritten. It holds `area` only: under
 *   `contentRoot`, the first folder inside it (none for a file directly in it); under
 *   `mirrorRoot`, the mirror root's last folder name. What a document is about, the repository a
 *   mirrored doc came from included, is frontmatter: the mirror writes `repos` into each copied
 *   doc, so the path is never read for it.
 * - `title` is the frontmatter `title`, else the first H1, else the file name.
 * - `date` is the frontmatter `date` (notes) or `created` (specs), when it is a real date.
 * - `version` is the file's blob SHA: it changes exactly when the file does, and it is what
 *   GitHub's contents API compares on a write, so a version from `GET /documents` can be sent
 *   straight back to rewrite or delete the file.
 * - `url` points at the file at the indexed commit, so it shows what was indexed.
 */
@Service()
@Scope(ProviderScope.SINGLETON)
export class GitDocumentParser {
    private readonly log: BaseLogger;

    public constructor(
        private readonly frontmatter: FrontmatterService,
        private readonly chunker: MarkdownChunkerService,
        @Inject(Logger) logger: Logger
    ) {
        this.log = logger.child('GIT_SOURCE');
    }

    /** `git` gives the KB's roots, from which `computed` is derived. */
    public parse(path: string, text: string, blob: string, commit: string, repository: GitHubRepositoryDTO, git: GitRootsConfig): SourceDocument {
        const { data, body, error } = this.frontmatter.parse(text);

        if (CommonUtils.notUndefined(error)) {
            this.log.warn('Frontmatter ignored.', { event: 'GIT_SOURCE_FRONTMATTER', path, error });
        }

        const segments = path.split('/');
        const computed = GitDocumentParser.computed(git, path);

        return {
            externalId: path,
            title: GitDocumentParser.stringField(data.title) ?? this.chunker.extractTitle(body) ?? GitDocumentParser.baseName(path),
            date: GitDocumentParser.dateField(data.date) ?? GitDocumentParser.dateField(data.created),
            url: `${repository.htmlUrl}/blob/${commit}/${path.split('/').map(encodeURIComponent).join('/')}`,
            content: text,
            version: blob,
            metadata: { ...data },
            computed,
            ...(segments[segments.length - 1] === HISTORY_FILE ? { chunking: ChunkingMode.Entries } : {})
        };
    }

    private static computed(git: GitRootsConfig, path: string): Record<string, unknown> {
        const location = GitRoots.locate(git, path);

        if (CommonUtils.isNull(location)) {
            return {};
        }

        if (location.root === GitRoot.Content) {
            const inside = location.relative.split('/');

            return inside.length > 1 ? { area: inside[0] } : {};
        }

        return { area: git.mirrorRoot!.split('/').filter((segment) => StringUtils.isNotEmpty(segment)).pop() };
    }

    private static stringField(value: unknown): string | null {
        // Typed loosely so the guard can narrow it; a non-string fails the guard at runtime.
        const text = value as string | null | undefined;

        return StringUtils.isNotEmpty(text) ? text.trim() : null;
    }

    /** `YYYY-MM-DD` that is a real calendar date — `2026-02-30` is not, and would fail the insert. */
    private static dateField(value: unknown): string | null {
        if (!StringUtils.isString(value) || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
            return null;
        }

        const parsed = new Date(`${value}T00:00:00Z`);

        return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value) ? value : null;
    }

    private static baseName(path: string): string {
        return path.split('/').pop()!.replace(/\.[^.]+$/, '');
    }
}
