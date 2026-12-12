export interface MigrationRunResult {
    /** Names applied by this run, in order. Empty when there was nothing to do. */
    readonly applied: string[];
}
