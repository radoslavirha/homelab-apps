import { z } from 'zod';
import { MigrationMode } from './MigrationMode.enum.js';

/**
 * The app's `migrations` configuration block.
 *
 * Every key has a default, so the block can be missing from a deployed config: an app adds it
 * as `migrations: MigrationsConfigSchema.prefault({})`, and an older config keeps parsing
 * (the repository's backward-compatibility rule for configuration).
 */
export const MigrationsConfigSchema = z.object({
    mode: z.enum(MigrationMode).default(MigrationMode.Apply)
});

export type MigrationsConfig = z.infer<typeof MigrationsConfigSchema>;
