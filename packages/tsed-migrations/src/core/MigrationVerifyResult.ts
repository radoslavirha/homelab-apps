export interface MigrationVerifyResult {
    /** Names recorded as applied in the database. */
    readonly applied: string[];
    /** Applied names this release has no file for: a newer release migrated the database. */
    readonly ahead: string[];
}
