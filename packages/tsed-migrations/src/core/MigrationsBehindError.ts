/** The database lacks migrations this release bundles: the migration Job did not run. */
export class MigrationsBehindError extends Error {
    public constructor(public readonly pending: string[]) {
        super(`The database is behind this release; pending migrations: ${pending.join(', ')}. Run "migrate up" first.`);
        this.name = 'MigrationsBehindError';
    }
}
