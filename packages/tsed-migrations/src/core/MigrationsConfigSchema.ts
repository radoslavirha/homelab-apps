import { z } from 'zod';
import { MigrationMode } from './MigrationMode.enum.js';

/**
 * The app's `migrations` configuration block.
 *
 * Every key has a default, so a configuration written before the app had migrations keeps parsing.
 * An app adds the block as `migrations: MigrationsConfigSchema.prefault({})`.
 */
export const MigrationsConfigSchema = z.object({
    mode: z.enum(MigrationMode).default(MigrationMode.Apply)
        .describe('`APPLY` applies every pending migration and creates what the app declares. `VERIFY` changes nothing and refuses to start while any of that is missing')
});

export type MigrationsConfig = z.infer<typeof MigrationsConfigSchema>;
