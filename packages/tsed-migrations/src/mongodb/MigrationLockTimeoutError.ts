/** Another runner held the migration lock for longer than this runner was willing to wait. */
export class MigrationLockTimeoutError extends Error {
    public constructor(
        public readonly holder: string | undefined,
        public readonly waitedMs: number
    ) {
        super(`Could not take the migration lock within ${waitedMs} ms; held by ${holder ?? 'unknown'}.`);
        this.name = 'MigrationLockTimeoutError';
    }
}
