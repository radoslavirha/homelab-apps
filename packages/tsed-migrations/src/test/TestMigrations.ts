import { fileURLToPath } from 'node:url';

/**
 * The fixture migration folders. `all` and `js` hold the same two migrations, `first` only the
 * first, `failing` one that throws. The `PG_*` folders are the Postgres ones: `PG_LATE` adds a
 * migration that sorts between the two, and the one in `PG_DISCONNECT` loses its connection.
 */
export class TestMigrations {
    public static readonly ALL = fileURLToPath(new URL('migrations/all', import.meta.url));
    public static readonly FIRST = fileURLToPath(new URL('migrations/first', import.meta.url));
    public static readonly FAILING = fileURLToPath(new URL('migrations/failing', import.meta.url));
    public static readonly JS = fileURLToPath(new URL('migrations/js', import.meta.url));

    public static readonly PG_ALL = fileURLToPath(new URL('migrations/pg/all', import.meta.url));
    public static readonly PG_FIRST = fileURLToPath(new URL('migrations/pg/first', import.meta.url));
    public static readonly PG_DISCONNECT = fileURLToPath(new URL('migrations/pg/disconnect', import.meta.url));
    public static readonly PG_LATE = fileURLToPath(new URL('migrations/pg/late', import.meta.url));

    public static readonly FIRST_NAME = '2026.01.01T00.00.00.first';
    public static readonly SECOND_NAME = '2026.01.02T00.00.00.second';

    public static readonly PG_FIRST_NAME = '1767225600000_first';
    public static readonly PG_LATE_NAME = '1767268800000_late';
    public static readonly PG_SECOND_NAME = '1767312000000_second';
}
