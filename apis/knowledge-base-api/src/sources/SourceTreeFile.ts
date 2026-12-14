/** One file a source holds under a folder, at one revision. */
export interface SourceTreeFile {
    /** The file's full id, the folder included. */
    readonly path: string;

    /** The source's own revision of the file (git: the blob SHA). */
    readonly version: string;
}
