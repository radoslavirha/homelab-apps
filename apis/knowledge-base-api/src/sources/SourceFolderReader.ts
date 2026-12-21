import type { SourceTreeFile } from './SourceTreeFile.js';

/**
 * Reads a folder of a source as it is at one revision: any folder, indexed or not, every file as raw
 * bytes. `signal` cancels a read.
 */
export interface SourceFolderReader {
    /** Every file under `folder` (an id prefix ending in `/`) at `revision`. None when there is no such folder. */
    list(folder: string, revision: string, signal?: AbortSignal): Promise<SourceTreeFile[]>;

    /** The bytes of a file {@link list} returned. */
    read(file: SourceTreeFile, signal?: AbortSignal): Promise<Buffer>;
}
