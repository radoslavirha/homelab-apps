/**
 * A pending migration sorts before one that is already applied, for example two branches that
 * each added a migration and merged in the other order. Applying it now would run it after a
 * migration it was written to precede, so the run stops instead. Rename the pending file to sort
 * after `lastApplied` (it has never run anywhere this check passed).
 */
export class MigrationOrderError extends Error {
    public constructor(
        public readonly outOfOrder: string[],
        public readonly lastApplied: string
    ) {
        super(`Pending migrations sort before the last applied one (${lastApplied}): ${outOfOrder.join(', ')}.`);
        this.name = 'MigrationOrderError';
    }
}
