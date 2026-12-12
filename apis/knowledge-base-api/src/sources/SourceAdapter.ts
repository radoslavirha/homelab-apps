import type { SourceChanges } from './SourceChanges.js';
import type { SourceLocation } from './SourceLocation.js';
import type { SourceRepository } from './SourceRepository.js';
import type { SourceRootPrefixes } from './SourceRootPrefixes.js';
import type { SourceSettings } from './SourceSettings.js';
import type { SourceFile, SourceWriter } from './SourceWriter.js';

/**
 * A source reports what changed since a cursor. `null` asks for everything. Adding a source
 * (a folder, say) is one implementation of this and a config entry.
 *
 * Writing is optional: a source that can be written has a {@link writer}; for any other, the
 * write routes answer `501`.
 *
 * Reading one named file is optional too: {@link file} serves a knowledge base's
 * `conventionsPath`, which need not be indexed. Without it, `GET /conventions` answers `501` for a
 * knowledge base that names one. It also reads `kb.yaml`, so a source without it serves nothing.
 *
 * A source that lays its documents out under {@link roots} says where an id lies with
 * {@link locate}; the layers above decide what a root means and never read the source's own config.
 */
export interface SourceAdapter {
    readonly writer?: SourceWriter;

    /**
     * The roots this source indexes, by id prefix. Optional: a source without roots has one flat
     * space of ids.
     */
    readonly roots?: SourceRootPrefixes;

    /** Which root `id` lies under, or `null` when it is under none. Optional, with {@link roots}. */
    locate?(id: string): SourceLocation | null;

    /**
     * One file — any path, indexed or not — or `null` when there is none. As the source holds it
     * now, or at `revision` (a cursor this source reported; for git, a commit SHA) when given.
     * `signal` cancels the read.
     */
    file?(path: string, revision?: string, signal?: AbortSignal): Promise<SourceFile | null>;

    /**
     * The revision the source is at now, in the form {@link changes} reports as its cursor (git:
     * the branch tip's commit SHA). Optional: a write checks the KB's rules at this revision, and a
     * source without it has no rules to check.
     */
    head?(signal?: AbortSignal): Promise<string>;

    /**
     * The settings the source declares itself at `revision`. Optional: without it the API config
     * alone applies. Rejects with `InvalidSettingsError` for a value that cannot be used.
     */
    settings?(revision: string, signal?: AbortSignal): Promise<SourceSettings>;

    /** The repository and branch the source reads, resolved. Optional: a source need not be a repository. */
    repository?(): Promise<SourceRepository>;

    /** `signal` cancels the read: the adapter stops between files and aborts the call in flight. */
    changes(cursor: string | null, signal?: AbortSignal): Promise<SourceChanges>;
}
