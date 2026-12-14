import { CommonUtils } from '@radoslavirha/utils';
import type { KnowledgeBaseSettings } from '../models/config/KnowledgeBaseSettings.js';
import { GitRoots } from '../models/config/GitRoots.js';
import type { SourceAdapter } from '../sources/SourceAdapter.js';
import { GitSettingsReader } from '../sources/git/GitSettingsReader.js';
import type { SourceChanges } from '../sources/SourceChanges.js';
import type { SourceFolderReader } from '../sources/SourceFolderReader.js';
import type { SourceListing } from '../sources/SourceListing.js';
import type { SourceLocation } from '../sources/SourceLocation.js';
import type { SourceRepository } from '../sources/SourceRepository.js';
import type { SourceRootPrefixes } from '../sources/SourceRootPrefixes.js';
import type { SourceSettings } from '../sources/SourceSettings.js';
import type { SourceFile } from '../sources/SourceWriter.js';

/**
 * A source whose next answer the test sets, recording the cursors it was asked with. With
 * `hanging`, a read never answers until its signal aborts — a long first build, stopped. Single
 * files (`file`) come from what the test seeds per revision, and every read is recorded. Its roots
 * are the settings', so the layers above locate ids as they would on the git source.
 */
export class FakeSourceAdapter implements SourceAdapter {
    public readonly cursors: (string | null)[] = [];
    /** What every `changes` call was asked to list. */
    public readonly listings: SourceListing[] = [];
    public next: SourceChanges = { upserts: [], deletes: [], cursor: 'c0', complete: false };
    public failure: Error | undefined;
    public hanging = false;
    /** Reads in progress: a test waits for one before stopping it. */
    public reading = 0;
    /** Files `file` serves, by revision and then path. A revision not here holds no files. */
    public readonly files = new Map<string, Map<string, string>>();
    /** Every `file` call, in order. */
    public readonly fileReads: { path: string; revision: string | undefined }[] = [];
    /** When set, `file` rejects with it: the source unreachable. */
    public fileFailure: Error | undefined;

    /** Folders of the seeded files of a revision. */
    public readonly folders: SourceFolderReader = {
        list: (folder, revision) => Promise.resolve(
            [...this.files.get(revision)?.keys() ?? []]
                .filter((path) => path.startsWith(folder))
                .map((path) => ({ path, version: `${revision}:${path}` }))
        ),
        read: ({ path, version }) => {
            const revision = version.slice(0, -(path.length + 1));

            return Promise.resolve(Buffer.from(this.files.get(revision)?.get(path) ?? '', 'utf-8'));
        }
    };

    /** The `kb.yaml` of every revision that seeds none; `null` for a source without one. */
    public kbYaml: string | null = 'id: development\n';

    public repository(): Promise<SourceRepository> {
        return Promise.resolve({ branch: 'main', webUrl: 'https://github.test/someone/kb' });
    }

    public roots(settings: KnowledgeBaseSettings): SourceRootPrefixes {
        return GitRoots.roots(settings);
    }

    public locate(id: string, settings: KnowledgeBaseSettings): SourceLocation | null {
        return GitRoots.locate(settings, id);
    }

    /** The test puts `content` at `path` in `revision`. */
    public seed(revision: string, path: string, content: string): void {
        const files = this.files.get(revision) ?? new Map<string, string>();

        files.set(path, content);
        this.files.set(revision, files);
    }

    public file(path: string, revision?: string, signal?: AbortSignal): Promise<SourceFile | null> {
        this.fileReads.push({ path, revision });

        if (signal?.aborted) {
            return Promise.reject(signal.reason);
        }

        if (CommonUtils.notUndefined(this.fileFailure)) {
            return Promise.reject(this.fileFailure);
        }

        const content = this.files.get(revision ?? this.next.cursor)?.get(path)
            ?? (path === 'kb.yaml' ? this.kbYaml ?? undefined : undefined);

        return Promise.resolve(CommonUtils.isUndefined(content) ? null : { content, version: `${revision}:${path}` });
    }

    /** Declared settings, read from the seeded files as the git source reads them. */
    public settings(revision: string, signal?: AbortSignal): Promise<SourceSettings> {
        return new GitSettingsReader({ read: (path, commit, cancel) => this.file(path, commit, cancel) }).read(revision, signal);
    }

    /** The source's tip: the cursor its next `changes` reports. */
    public head(): Promise<string> {
        return Promise.resolve(this.next.cursor);
    }

    public changes(cursor: string | null, listing: SourceListing): Promise<SourceChanges> {
        const { signal } = listing;

        this.cursors.push(cursor);
        this.listings.push(listing);

        if (this.hanging) {
            this.reading++;

            return new Promise((_resolve, reject) => {
                const stop = (): void => {
                    this.reading--;
                    reject(signal?.reason);
                };

                if (signal?.aborted) {
                    stop();
                }
                signal?.addEventListener('abort', stop, { once: true });
            });
        }

        return CommonUtils.isUndefined(this.failure) ? Promise.resolve(this.next) : Promise.reject(this.failure);
    }
}
