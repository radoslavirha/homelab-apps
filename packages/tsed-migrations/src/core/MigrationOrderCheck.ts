import { CommonUtils } from '@radoslavirha/utils';
import { MigrationOrderError } from './MigrationOrderError.js';

/**
 * Pending migrations must all sort after every applied one. umzug runs whatever is pending
 * without this check (spec, "Libraries checked in source").
 *
 * Names compare by UTF-16 code units, the same order the engines sort files in, never by locale.
 */
export class MigrationOrderCheck {
    public assert(applied: readonly string[], pending: readonly string[]): void {
        if (CommonUtils.isEmpty(applied)) {
            return;
        }

        const lastApplied = applied.reduce((last, name) => (name > last ? name : last));
        const outOfOrder = pending.filter((name) => name < lastApplied);

        if (!CommonUtils.isEmpty(outOfOrder)) {
            throw new MigrationOrderError(outOfOrder, lastApplied);
        }
    }
}
