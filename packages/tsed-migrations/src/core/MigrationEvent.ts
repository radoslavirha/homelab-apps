import type { MigrationEventType } from './MigrationEventType.enum.js';

/** The lock is held and these migrations are about to run. */
export interface MigrationRunStartedEvent {
    readonly type: MigrationEventType.RunStarted;
    readonly pending: string[];
}

export interface MigrationAppliedEvent {
    readonly type: MigrationEventType.MigrationApplied;
    readonly name: string;
    readonly durationMs: number;
}

export interface MigrationRunFinishedEvent {
    readonly type: MigrationEventType.RunFinished;
    readonly applied: string[];
    readonly durationMs: number;
}

/** Emitted for any failure of `up`, including one before the lock was taken. */
export interface MigrationRunFailedEvent {
    readonly type: MigrationEventType.RunFailed;
    readonly error: unknown;
    readonly durationMs: number;
}

/**
 * The migrations folder does not exist, so it was read as holding none. Expected in an app with
 * no migrations yet (a build emits no folder for a source folder with no scripts); otherwise a
 * wrong `directory`. Log it as a warning.
 */
export interface MigrationFolderMissingEvent {
    readonly type: MigrationEventType.FolderMissing;
    readonly directory: string;
}

export type MigrationEvent =
    | MigrationRunStartedEvent
    | MigrationAppliedEvent
    | MigrationRunFinishedEvent
    | MigrationRunFailedEvent
    | MigrationFolderMissingEvent;

export type MigrationEventListener = (event: MigrationEvent) => void;
