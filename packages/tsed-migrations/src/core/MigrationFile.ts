export interface MigrationFile {
    /** The file's basename without its extension: what the database records. */
    readonly name: string;
    /** Absolute path, for `import()`. */
    readonly path: string;
}
