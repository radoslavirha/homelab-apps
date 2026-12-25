import { Injectable, ProviderScope } from '@tsed/di';
import type { MigrateUpCommand } from '../tsed/MigrationCommandRunner.js';

/** An app's `migrate` command, as `MigrationCommandRunner` resolves it. Tests spy on `up`. */
@Injectable({ scope: ProviderScope.SINGLETON })
export class TestMigrateCommand implements MigrateUpCommand {
    public up(): Promise<unknown> {
        return Promise.resolve();
    }
}
