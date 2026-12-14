import type { BaseLogger } from '@radoslavirha/tsed-logger';
import { CommonUtils, StringUtils } from '@radoslavirha/utils';
import { GitHubEndpoint } from '../../endpoints/github/GitHubEndpoint.js';
import type { GitHubBlobDTO } from '../../endpoints/github/dto/GitHubBlobDTO.js';
import type { GitHubCompareDTO } from '../../endpoints/github/dto/GitHubCompareDTO.js';
import { GitHubCompareStatusDTO } from '../../endpoints/github/dto/GitHubCompareStatusDTO.enum.js';
import { GitHubFileStatusDTO } from '../../endpoints/github/dto/GitHubFileStatusDTO.enum.js';
import type { GitHubRepositoryDTO } from '../../endpoints/github/dto/GitHubRepositoryDTO.js';
import { GitHubTreeEntryTypeDTO } from '../../endpoints/github/dto/GitHubTreeEntryTypeDTO.enum.js';
import { GitRoots } from '../../models/config/GitRoots.js';
import type { GitKnowledgeBaseConfig } from '../../models/config/KnowledgeBaseConfig.js';
import type { KnowledgeBaseSettings } from '../../models/config/KnowledgeBaseSettings.js';
import type { SourceAdapter } from '../SourceAdapter.js';
import type { SourceChanges } from '../SourceChanges.js';
import type { SourceDocument } from '../SourceDocument.js';
import type { SourceFolderReader } from '../SourceFolderReader.js';
import type { SourceListing } from '../SourceListing.js';
import type { SourceLocation } from '../SourceLocation.js';
import type { SourceRepository } from '../SourceRepository.js';
import type { SourceRootPrefixes } from '../SourceRootPrefixes.js';
import type { SourceSettings } from '../SourceSettings.js';
import type { SourceFile, SourceWriter } from '../SourceWriter.js';
import type { GitDocumentParser } from './GitDocumentParser.js';
import { GitFileReader } from './GitFileReader.js';
import { GitFolderReader } from './GitFolderReader.js';
import type { GitHubRepositoryService } from './GitHubRepositoryService.js';
import { GitSettingsReader } from './GitSettingsReader.js';
import { GitSourceWriter } from './GitSourceWriter.js';

/** GitHub lists at most this many files for a whole comparison; reaching it means "maybe more". */
export const GITHUB_COMPARE_FILE_LIMIT = 300;

/** A generated docs history: git data, not knowledge, so never indexed. */
const HISTORY_FILE = '_history.md';

/** A file to read: its path and the SHA of its blob. */
interface BlobRef {
    readonly path: string;
    readonly sha: string;
}

/**
 * A git knowledge base read through the GitHub API — no clone, no `git` binary in the image.
 *
 * The cursor is the last indexed commit. A run compares it with the commit it lists (the branch
 * tip, {@link head}) and fetches only the files that changed. It falls back to listing the whole tree — and reports the result as
 * `complete`, so anything else stored is deleted — when there is no cursor yet, when the cursor
 * commit is gone (a force-push), when history diverged, or when the comparison may have been
 * cut off at GitHub's 300-file limit.
 *
 * It is writable: {@link writer} commits through GitHub's contents API. {@link file} reads any one
 * file on the branch, indexed or not, and {@link folders} a whole folder at one commit.
 *
 * Not a DI provider: one instance per knowledge base, built by `GitSourceAdapterBuilder`.
 */
export class GitSourceAdapter implements SourceAdapter {
    public readonly writer: SourceWriter;
    public readonly folders: SourceFolderReader;
    private readonly reader: GitFileReader;
    private readonly settingsReader: GitSettingsReader;

    public constructor(
        private readonly kb: GitKnowledgeBaseConfig,
        private readonly repositories: GitHubRepositoryService,
        private readonly github: GitHubEndpoint,
        private readonly parser: GitDocumentParser,
        private readonly concurrency: number,
        private readonly log: BaseLogger
    ) {
        this.writer = new GitSourceWriter(kb, repositories, github);
        this.reader = new GitFileReader(kb, repositories, github);
        this.folders = new GitFolderReader(kb, repositories, github);
        this.settingsReader = new GitSettingsReader(this.reader);
    }

    /** The content root, and the mirror root when set. */
    public roots(settings: KnowledgeBaseSettings): SourceRootPrefixes {
        return GitRoots.roots(settings);
    }

    /** Which of the {@link roots} `id` lies under. */
    public locate(id: string, settings: KnowledgeBaseSettings): SourceLocation | null {
        return GitRoots.locate(settings, id);
    }

    /** `revision` is a commit SHA: the cursor this adapter reports. */
    public file(path: string, revision?: string, signal?: AbortSignal): Promise<SourceFile | null> {
        return this.reader.read(path, revision, signal);
    }

    /** What `kb.yaml` and `.ok/config.yml` declare at commit `revision`. */
    public settings(revision: string, signal?: AbortSignal): Promise<SourceSettings> {
        return this.settingsReader.read(revision, signal);
    }

    /** The branch tip's commit SHA. */
    public head(signal?: AbortSignal): Promise<string> {
        return this.forgetOnFailure(async () => {
            const repository = await this.repositories.repository(this.kb);
            const branch = await this.github.getBranch(repository, this.kb.git.branch ?? repository.defaultBranch, signal);

            return branch.commit.sha;
        });
    }

    /** The configured branch, else the repository's default one. */
    public async repository(): Promise<SourceRepository> {
        const repository = await this.repositories.repository(this.kb);

        return {
            branch: this.kb.git.branch ?? repository.defaultBranch,
            webUrl: repository.htmlUrl
        };
    }

    public changes(cursor: string | null, listing: SourceListing): Promise<SourceChanges> {
        return this.forgetOnFailure(() => this.read(cursor, listing));
    }

    private async forgetOnFailure<T>(call: () => Promise<T>): Promise<T> {
        try {
            return await call();
        } catch (error) {
            // The installation may have changed (key rotated, App moved) or the token been rotated: find it again next run.
            this.repositories.forget(this.kb);
            throw error;
        }
    }

    private async read(cursor: string | null, { revision: head, settings, signal }: SourceListing): Promise<SourceChanges> {
        const repository = await this.repositories.repository(this.kb);

        if (cursor === head) {
            return { upserts: [], deletes: [], cursor: head, complete: false };
        }

        if (CommonUtils.notNull(cursor)) {
            const diff = await this.diff(repository, cursor, head, settings, signal);

            if (CommonUtils.notNull(diff)) {
                return {
                    upserts: await this.fetch(repository, head, diff.changed, settings, signal),
                    deletes: diff.deleted,
                    cursor: head,
                    complete: false
                };
            }
        }

        const tree = await this.github.getTree(repository, head, signal);

        if (tree.truncated) {
            throw new Error('GitHub truncated the tree listing; the repository is too large to list in one call.');
        }

        const blobs = tree.tree
            .filter((entry) => entry.type === GitHubTreeEntryTypeDTO.Blob && GitSourceAdapter.included(entry.path, settings))
            .map((entry) => ({ path: entry.path, sha: entry.sha }));

        return { upserts: await this.fetch(repository, head, blobs, settings, signal), deletes: [], cursor: head, complete: true };
    }

    /** Changed and deleted paths from `base` to `head`, or `null` when a full listing is needed. */
    private async diff(
        repository: GitHubRepositoryDTO,
        base: string,
        head: string,
        settings: KnowledgeBaseSettings,
        signal?: AbortSignal
    ): Promise<{ changed: BlobRef[]; deleted: string[] } | null> {
        let comparison: GitHubCompareDTO;

        try {
            comparison = await this.github.compare(repository, base, head, signal);
        } catch (error) {
            if (GitHubEndpoint.isNotFound(error)) {
                this.log.warn('Indexed commit no longer exists; listing the whole tree.', { event: 'GIT_SOURCE_FULL', base, head });

                return null;
            }

            throw error;
        }

        if (comparison.status !== GitHubCompareStatusDTO.Ahead && comparison.status !== GitHubCompareStatusDTO.Identical) {
            this.log.warn('Branch history diverged from the indexed commit; listing the whole tree.', {
                event: 'GIT_SOURCE_FULL',
                status: comparison.status
            });

            return null;
        }

        if (comparison.files.length >= GITHUB_COMPARE_FILE_LIMIT) {
            this.log.info('Comparison may be truncated; listing the whole tree.', { event: 'GIT_SOURCE_FULL' });

            return null;
        }

        const changed: BlobRef[] = [];
        const deleted: string[] = [];

        for (const file of comparison.files) {
            if (file.status === GitHubFileStatusDTO.Unchanged) {
                continue;
            }

            if (file.status === GitHubFileStatusDTO.Removed) {
                deleted.push(file.filename);
                continue;
            }

            if (file.status === GitHubFileStatusDTO.Renamed && CommonUtils.notUndefined(file.previousFilename)) {
                deleted.push(file.previousFilename);
            }

            // A file without a blob (a submodule pointer) has nothing to read.
            if (StringUtils.isNotEmpty(file.sha)) {
                changed.push({ path: file.filename, sha: file.sha });
            }
        }

        return {
            changed: changed.filter((blob) => GitSourceAdapter.included(blob.path, settings)),
            deleted: deleted.filter((path) => GitSourceAdapter.included(path, settings))
        };
    }

    /** Fetches blobs a few at a time and parses each into a document. An abort stops every worker. */
    private async fetch(
        repository: GitHubRepositoryDTO,
        commit: string,
        blobs: readonly BlobRef[],
        settings: KnowledgeBaseSettings,
        signal?: AbortSignal
    ): Promise<SourceDocument[]> {
        const documents: SourceDocument[] = new Array(blobs.length);
        let next = 0;

        // The first failing worker aborts the others, so no read outlives the run.
        const failure = new AbortController();
        const workerSignal = CommonUtils.isNil(signal) ? failure.signal : AbortSignal.any([signal, failure.signal]);

        const worker = async (): Promise<void> => {
            try {
                while (next < blobs.length) {
                    workerSignal.throwIfAborted();

                    const index = next++;
                    const blob = blobs[index];
                    const text = GitSourceAdapter.text(await this.github.getBlob(repository, blob.sha, workerSignal));

                    documents[index] = this.parser.parse(blob.path, text, blob.sha, commit, repository, settings);
                }
            } catch (error) {
                failure.abort(error);
                throw error;
            }
        };

        await Promise.all(Array.from({ length: Math.min(this.concurrency, blobs.length) }, worker));

        return documents;
    }

    /** Under a root, with one of the `extensions`, under no `exclude` prefix, and no docs history. */
    private static included(path: string, settings: KnowledgeBaseSettings): boolean {
        const { exclude, extensions } = settings;

        return GitRoots.prefixes(settings).some((prefix) => path.startsWith(prefix))
            && !exclude.some((prefix) => path.startsWith(prefix))
            && extensions.some((extension) => path.endsWith(extension))
            && path.split('/').pop() !== HISTORY_FILE;
    }

    /** A blob's content as UTF-8 text. GitHub sends it base64-encoded. */
    private static text(blob: GitHubBlobDTO): string {
        return Buffer.from(blob.content, blob.encoding === 'base64' ? 'base64' : 'utf-8').toString('utf-8');
    }
}
