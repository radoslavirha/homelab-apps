import type { ReconcileDrift } from './ReconcileDrift.js';

/** What the code or config declares is missing or different in the database: the migration Job did not reconcile. */
export class ReconcileDriftError extends Error {
    public constructor(public readonly drift: Readonly<Record<string, ReconcileDrift[]>>) {
        const lines = Object.entries(drift).flatMap(([reconciler, items]) => items.map((item) => `${reconciler}: ${item.subject}: ${item.detail}`));

        super(`The database does not match what this release declares: ${lines.join('; ')}. Run "migrate up" first.`);
        this.name = 'ReconcileDriftError';
    }
}
