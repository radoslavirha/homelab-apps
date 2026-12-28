import type { ReconcileDrift } from '../core/ReconcileDrift.js';
import type { Reconciler } from '../core/Reconciler.js';

/** The part of a mongoose `Model` the reconciler needs; any `Model` satisfies it. */
export interface IndexedModel {
    readonly modelName: string;
    init(): Promise<unknown>;
    createIndexes(): Promise<unknown>;
    diffIndexes(): Promise<{ toCreate: unknown[] }>;
}

/**
 * Every index the given models declare (spec D8). `apply()` runs after the numbered
 * migrations, in the Job, with mongoose's `autoIndex` off; `check()` runs in a `VERIFY` pod.
 *
 * Create-only: mongoose's `createIndexes()` never drops, and an index that exists with the same
 * key and options is left alone. Dropping an index is a numbered migration. `syncIndexes()`,
 * which drops what the schema no longer declares, is deliberately not used.
 *
 * Each build is awaited, unlike `autoIndex`, which builds in the background: a failure (a
 * unique index over duplicates, an index whose options changed under the same name) fails the
 * run instead of becoming an `index` event nobody reads.
 *
 * `check()` reads mongoose's `diffIndexes()`: its `toCreate` lists every declared index the
 * database lacks, or holds with other options. Its `toDrop` (indexes the schema does not
 * declare) is ignored, since state beyond what is declared is not drift.
 */
export class MongoIndexReconciler implements Reconciler {
    public readonly name = 'mongo-indexes';

    public constructor(private readonly models: readonly IndexedModel[]) {}

    public async apply(): Promise<void> {
        for (const model of this.models) {
            // mongoose creates a new model's collection in the background. An index requested while
            // that is under way can get lost: MongoDB answers "ok" and creates nothing.
            await model.init();
            await model.createIndexes();
        }
    }

    public async check(): Promise<ReconcileDrift[]> {
        const drift: ReconcileDrift[] = [];

        for (const model of this.models) {
            const { toCreate } = await model.diffIndexes();

            for (const index of toCreate) {
                drift.push({ subject: model.modelName, detail: `index ${JSON.stringify(index)} is missing or has other options` });
            }
        }

        return drift;
    }
}
