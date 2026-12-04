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

/** Without roots: the area whose second path segment names the repository a document was mirrored from. */
const MIRROR_AREA = 'mirror';

/**
 * Turns one file of a git knowledge base into a {@link SourceDocument}.
 *
 * - `metadata` is the frontmatter, exactly as written.
 * - `computed` is what the path says, kept apart from `metadata` so a frontmatter `area` or
 *   `repos` is never overwritten. `repos` names the repository a mirrored doc came from, so a
 *   `repos:` filter finds a repo's mirrored docs the same way it finds notes that name the repo in
 *   their frontmatter.
 *   - A KB with `contentRoot`: `area` is the first folder inside the content root (none for a file
 *     directly in it). Under `mirrorRoot`, `area` is the mirror root's last folder name and
 *     `repos: [<repo>]` comes from `<mirrorRoot><repo>/`.
 *   - A KB without: `area` is the first path segment (`raw`, `work`, `mirror`), and under
 *     `mirror/<repo>/`, `repos: [<repo>]`.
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

    /** `git` gives the KB's roots; absent, the document is parsed as in a KB without roots. */
    public parse(path: string, text: string, blob: string, commit: string, repository: GitHubRepositoryDTO, git?: GitRootsConfig): SourceDocument {
        const { data, body, error } = this.frontmatter.parse(text);

        if (CommonUtils.notUndefined(error)) {
            this.log.warn('Frontmatter ignored.', { event: 'GIT_SOURCE_FRONTMATTER', path, error });
        }

        const segments = path.split('/');
        const computed = CommonUtils.isUndefined(git) || CommonUtils.isUndefined(git.contentRoot)
            ? GitDocumentParser.computedWithoutRoots(segments)
            : GitDocumentParser.computedInRoots(git, path);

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

    private static computedWithoutRoots(segments: readonly string[]): Record<string, unknown> {
        const computed: Record<string, unknown> = {};

        if (segments.length > 1) {
            computed.area = segments[0];
        }

        if (segments[0] === MIRROR_AREA && segments.length > 2) {
            computed.repos = [segments[1]];
        }

        return computed;
    }

    private static computedInRoots(git: GitRootsConfig, path: string): Record<string, unknown> {
        const location = GitRoots.locate(git, path);

        if (CommonUtils.isNull(location)) {
            return {};
        }

        const inside = location.relative.split('/');

        if (location.root === GitRoot.Content) {
            return inside.length > 1 ? { area: inside[0] } : {};
        }

        const area = git.mirrorRoot!.split('/').filter((segment) => StringUtils.isNotEmpty(segment)).pop();

        return inside.length > 1 ? { area, repos: [inside[0]] } : { area };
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
