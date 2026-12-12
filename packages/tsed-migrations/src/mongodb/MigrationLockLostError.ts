/**
 * The lease expired or was taken over while this runner held it, so another runner may be
 * applying migrations now. The run stops before its next migration.
 */
export class MigrationLockLostError extends Error {
    public constructor(public readonly owner: string) {
        super(`Lost the migration lock (owner ${owner}); stopped before the next migration.`);
        this.name = 'MigrationLockLostError';
    }
}
