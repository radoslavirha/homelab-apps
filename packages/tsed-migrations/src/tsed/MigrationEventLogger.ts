import type { Logger } from '@radoslavirha/tsed-logger';
import { CommonUtils } from '@radoslavirha/utils';
import type { MigrationEvent } from '../core/MigrationEvent.js';
import { MigrationEventType } from '../core/MigrationEventType.enum.js';
import type { Migrator } from '../core/Migrator.js';

/** Logs what an engine reports while it works, one line per event. */
export class MigrationEventLogger {
    /** The `event` field of every line about migrations. */
    public static readonly EVENT = 'DB_MIGRATION';

    public constructor(private readonly logger: Logger) {}

    /** Runs `work` and logs the events of `migrator` until it ends. */
    public async during<T>(migrator: Migrator, work: () => Promise<T>): Promise<T> {
        const unsubscribe = migrator.events.subscribe((event) => this.log(event));

        try {
            return await work();
        } finally {
            unsubscribe();
        }
    }

    /** A failed run is not logged: its error is rethrown, and whoever ends the process logs it once. */
    private log(event: MigrationEvent): void {
        if (event.type === MigrationEventType.RunStarted && !CommonUtils.isEmpty(event.pending)) {
            this.logger.info('Applying migrations.', { event: MigrationEventLogger.EVENT, pending: event.pending });
        } else if (event.type === MigrationEventType.MigrationApplied) {
            this.logger.info('Migration applied.', { event: MigrationEventLogger.EVENT, migration: event.name, durationMs: event.durationMs });
        } else if (event.type === MigrationEventType.FolderMissing) {
            this.logger.warn('The migrations folder does not exist; read as holding none.', { event: MigrationEventLogger.EVENT, directory: event.directory });
        }
    }
}
