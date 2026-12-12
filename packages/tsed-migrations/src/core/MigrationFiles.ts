import type { Dirent } from 'node:fs';
import { readdir } from 'node:fs/promises';
import path from 'node:path';
import { CommonUtils } from '@radoslavirha/utils';
import { MigrationDefinitionError } from './MigrationDefinitionError.js';
import { MigrationEventType } from './MigrationEventType.enum.js';
import { MigrationEvents } from './MigrationEvents.js';
import type { MigrationFile } from './MigrationFile.js';

/**
 * Lists the migrations of one folder, named by basename without extension.
 *
 * The name is what the database records, so it must not depend on where the code runs from:
 * the image loads `dist/migrations/<x>.js`, tests and local runs load `src/migrations/<x>.ts`.
 * Keeping the extension would make each see the other's migrations as pending.
 *
 * Takes `.js`, `.mjs`, `.cjs`, `.ts`, `.mts` and `.cts`. Skips declarations (`.d.ts`), source
 * maps and specs (`*.spec.*`, `*.test.*`), so a migration may keep its spec beside it.
 *
 * A folder that does not exist holds no migrations, and `FolderMissing` is emitted: an app with
 * none yet has no folder in `dist/`, because the build emits nothing for a source folder that
 * holds only a `.gitkeep`. Any other read error fails the call.
 */
export class MigrationFiles {
    private static readonly SCRIPT = /\.[cm]?[jt]s$/;
    private static readonly SKIPPED = /\.d\.[cm]?ts$|\.(?:spec|test)\.[cm]?[jt]s$/;

    public constructor(private readonly events: MigrationEvents = new MigrationEvents()) {}

    public async list(directory: string): Promise<MigrationFile[]> {
        const entries = await this.read(directory);
        const files = entries
            .filter((entry) => entry.isFile() && MigrationFiles.SCRIPT.test(entry.name) && !MigrationFiles.SKIPPED.test(entry.name))
            .map((entry) => ({ name: this.nameOf(entry.name), path: path.join(directory, entry.name) }))
            .sort((a, b) => (a.name < b.name ? -1 : 1));

        this.assertUnique(files);

        return files;
    }

    public nameOf(file: string): string {
        return path.parse(file).name;
    }

    private async read(directory: string): Promise<Dirent[]> {
        try {
            return await readdir(directory, { withFileTypes: true });
        } catch (error) {
            if (this.isMissing(error)) {
                this.events.emit({ type: MigrationEventType.FolderMissing, directory });

                return [];
            }

            throw error;
        }
    }

    private isMissing(error: unknown): boolean {
        return error instanceof Error && 'code' in error && error.code === 'ENOENT';
    }

    private assertUnique(files: readonly MigrationFile[]): void {
        const duplicate = files.find((file, index) => index > 0 && files[index - 1].name === file.name);

        if (CommonUtils.notUndefined(duplicate)) {
            throw new MigrationDefinitionError(`Two migration files are named "${duplicate.name}" in ${path.dirname(duplicate.path)}.`);
        }
    }
}
