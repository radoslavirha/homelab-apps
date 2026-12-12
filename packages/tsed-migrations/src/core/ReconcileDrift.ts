/** One thing a `Reconciler` declares that the database lacks, or holds differently. */
export interface ReconcileDrift {
    /** What is affected, e.g. a model or table name. */
    readonly subject: string;
    /** What is missing or different, in words an operator can act on. */
    readonly detail: string;
}
