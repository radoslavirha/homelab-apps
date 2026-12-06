/** The part of a mongoose `Model` the reconcile needs; any `Model` satisfies it. */
export interface IndexedModel {
    readonly modelName: string;
    createIndexes(): Promise<unknown>;
}

/**
 * Creates every index the current models declare (spec D8). Runs after the numbered
 * migrations, in the Job, with mongoose's `autoIndex` off.
 *
 * Create-only: mongoose's `createIndexes()` never drops, and an index that exists with the same
 * key and options is left alone. Dropping an index is a numbered migration. `syncIndexes()`,
 * which drops what the schema no longer declares, is deliberately not used.
 *
 * Each build is awaited, unlike `autoIndex`, which builds in the background: a failure (a
 * unique index over duplicates, an index whose options changed under the same name) fails the
 * run instead of becoming an `index` event nobody reads.
 */
export class MongoIndexReconciler {
    /** @returns the model names whose indexes were ensured, in order. */
    public async ensureDeclaredIndexes(models: readonly IndexedModel[]): Promise<string[]> {
        const ensured: string[] = [];

        for (const model of models) {
            await model.createIndexes();
            ensured.push(model.modelName);
        }

        return ensured;
    }
}
