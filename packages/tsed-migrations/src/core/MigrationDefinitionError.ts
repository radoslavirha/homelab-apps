/** A migrations folder or file the engine cannot use as it is. */
export class MigrationDefinitionError extends Error {
    public constructor(message: string) {
        super(message);
        this.name = 'MigrationDefinitionError';
    }
}
