import type { KnowledgeBaseSettings } from '../models/config/KnowledgeBaseSettings.js';
import type { SourceChanges } from './SourceChanges.js';
import type { SourceFolderReader } from './SourceFolderReader.js';
import type { SourceListing } from './SourceListing.js';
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
 * Reading a folder is optional as well: {@link folders} serves a knowledge base's `skillsPath`.
 * Without it, `GET /skills` answers `501` for a knowledge base that names one.
 *
 * A source that lays its documents out under {@link roots} says where an id lies with
 * {@link locate}; the layers above decide what a root means and never read the source's own config.
 * Both answer by the settings they are given: the repository may move a root from one revision to
 * the next.
 */
export interface SourceAdapter {
    readonly writer?: SourceWriter;

    /** Any folder at a revision, indexed or not. Optional. */
    readonly folders?: SourceFolderReader;

    /**
     * The roots this source indexes under `settings`, by id prefix. Optional: a source without roots
     * has one flat space of ids.
     */
    roots?(settings: KnowledgeBaseSettings): SourceRootPrefixes;

    /** Which root `id` lies under, or `null` when it is under none. Optional, with {@link roots}. */
    locate?(id: string, settings: KnowledgeBaseSettings): SourceLocation | null;

    /**
     * One file — any path, indexed or not — or `null` when there is none. As the source holds it
     * now, or at `revision` (a cursor this source reported; for git, a commit SHA) when given.
     * `signal` cancels the read.
     */
    file?(path: string, revision?: string, signal?: AbortSignal): Promise<SourceFile | null>;

    /**
     * The revision the source is at now, in the form {@link changes} reports as its cursor (git:
     * the branch tip's commit SHA). Optional: a write checks the KB's rules at this revision, and a
     * source without it has no rules to check. An index run lists this revision, so a source without
     * it is not indexed.
     */
    head?(signal?: AbortSignal): Promise<string>;

    /**
     * The settings the source declares itself at `revision`. Optional: without it the API config
     * alone applies. Rejects with `InvalidSettingsError` for a value that cannot be used.
     */
    settings?(revision: string, signal?: AbortSignal): Promise<SourceSettings>;

    /** The repository and branch the source reads, resolved. Optional: a source need not be a repository. */
    repository?(): Promise<SourceRepository>;

    /** What changed from `cursor` to the listing's revision. */
    changes(cursor: string | null, listing: SourceListing): Promise<SourceChanges>;
}
