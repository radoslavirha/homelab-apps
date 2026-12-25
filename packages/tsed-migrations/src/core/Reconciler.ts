import type { ReconcileDrift } from './ReconcileDrift.js';

/**
 * State the code or config declares and no numbered migration records, such as indexes from
 * schema decorators or a row per configured item. Idempotent and create-only.
 *
 * The migration Job (and the boot step in `APPLY`) runs `apply()` after the migrations; the boot
 * step in `VERIFY` runs only `check()`, so a deployed pod runs no DDL and still notices what is
 * missing.
 */
export interface Reconciler {
    /** Names the reconciler in logs and in `ReconcileDriftError`. */
    readonly name: string;
    /** Creates what is missing. Never drops: removing state is a numbered migration. */
    apply(): Promise<void>;
    /**
     * Read-only: what is missing or different. State the database has beyond what is declared
     * (an index a newer release created) is not drift, the same rule as "a database ahead is
     * accepted".
     */
    check(): Promise<ReconcileDrift[]>;
}
