import type { MigrationEvent, MigrationEventListener } from './MigrationEvent.js';

/**
 * Where an engine reports what a run does, so the app can instrument it (`runJob`, metrics,
 * logs) without this package depending on the app's telemetry (spec D15).
 *
 * Listeners run synchronously, in the order they subscribed. A listener that throws fails the
 * run, so keep them to recording.
 */
export class MigrationEvents {
    private readonly listeners = new Set<MigrationEventListener>();

    /** @returns a function that removes the listener again. */
    public subscribe(listener: MigrationEventListener): () => void {
        this.listeners.add(listener);

        return () => this.listeners.delete(listener);
    }

    public emit(event: MigrationEvent): void {
        for (const listener of this.listeners) {
            listener(event);
        }
    }
}
