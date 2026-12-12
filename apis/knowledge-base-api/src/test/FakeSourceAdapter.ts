import { CommonUtils } from '@radoslavirha/utils';
import type { SourceAdapter } from '../sources/SourceAdapter.js';
import { GitSettingsReader } from '../sources/git/GitSettingsReader.js';
import type { SourceChanges } from '../sources/SourceChanges.js';
import type { SourceLocation } from '../sources/SourceLocation.js';
import type { SourceRepository } from '../sources/SourceRepository.js';
import { SourceRoot } from '../sources/SourceRoot.enum.js';
import type { SourceRootPrefixes } from '../sources/SourceRootPrefixes.js';
import type { SourceSettings } from '../sources/SourceSettings.js';
import type { SourceFile } from '../sources/SourceWriter.js';

/**
 * A source whose next answer the test sets, recording the cursors it was asked with. With
 * `hanging`, a read never answers until its signal aborts — a long first build, stopped. Single
 * files (`file`) come from what the test seeds per revision, and every read is recorded. Its roots
 * are `config/test.json`'s, so the layers above locate ids as they would on the git source.
 */
export class FakeSourceAdapter implements SourceAdapter {
    public readonly cursors: (string | null)[] = [];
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

    /** The `kb.yaml` of every revision that seeds none; `null` for a source without one. */
    public kbYaml: string | null = 'id: development\n';

    /** `config/test.json`'s roots. */
    public readonly roots: SourceRootPrefixes = { [SourceRoot.Content]: 'content/', [SourceRoot.Mirror]: 'mirror/' };

    public repository(): Promise<SourceRepository> {
        return Promise.resolve({ branch: 'main', webUrl: 'https://github.test/someone/kb' });
    }

    /** Which of {@link roots} `id` starts with, and the rest of it. */
    public locate(id: string): SourceLocation | null {
        for (const root of [SourceRoot.Content, SourceRoot.Mirror]) {
            const prefix = this.roots[root];

            if (CommonUtils.notUndefined(prefix) && id.startsWith(prefix)) {
                return { root, relative: id.slice(prefix.length) };
            }
        }

        return null;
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

    public changes(cursor: string | null, signal?: AbortSignal): Promise<SourceChanges> {
        this.cursors.push(cursor);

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
