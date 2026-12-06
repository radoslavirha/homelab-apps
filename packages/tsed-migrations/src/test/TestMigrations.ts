import { fileURLToPath } from 'node:url';

/** The fixture migration folders. `all` and `js` hold the same two migrations, `first` only the first. */
export class TestMigrations {
    public static readonly ALL = fileURLToPath(new URL('migrations/all', import.meta.url));
    public static readonly FIRST = fileURLToPath(new URL('migrations/first', import.meta.url));
    public static readonly JS = fileURLToPath(new URL('migrations/js', import.meta.url));

    public static readonly FIRST_NAME = '2026.01.01T00.00.00.first';
    public static readonly SECOND_NAME = '2026.01.02T00.00.00.second';
}
