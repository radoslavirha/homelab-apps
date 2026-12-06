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

export type MigrationEvent =
    | MigrationRunStartedEvent
    | MigrationAppliedEvent
    | MigrationRunFinishedEvent
    | MigrationRunFailedEvent;

export type MigrationEventListener = (event: MigrationEvent) => void;
