import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { MigrationEvent } from './MigrationEvent.js';
import { MigrationEventType } from './MigrationEventType.enum.js';
import { MigrationEvents } from './MigrationEvents.js';
import { MigrationFiles } from './MigrationFiles.js';

const recording = (): { events: MigrationEvents; seen: MigrationEvent[] } => {
    const events = new MigrationEvents();
    const seen: MigrationEvent[] = [];
    events.subscribe((event) => seen.push(event));

    return { events, seen };
};

describe('MigrationFiles', () => {
    it('Should read a folder that does not exist as holding none, and report it', async () => {
        expect.assertions(2);
        const { events, seen } = recording();
        const directory = path.join(mkdtempSync(path.join(tmpdir(), 'migration-files-')), 'mongo');

        expect(await new MigrationFiles(events).list(directory)).toEqual([]);
        expect(seen).toEqual([{ type: MigrationEventType.FolderMissing, directory }]);
    });

    it('Should fail on any other read error', async () => {
        expect.assertions(2);
        const { events, seen } = recording();
        const file = path.join(mkdtempSync(path.join(tmpdir(), 'migration-files-')), 'not-a-folder');
        writeFileSync(file, '');

        await expect(new MigrationFiles(events).list(file)).rejects.toMatchObject({ code: 'ENOTDIR' });
        expect(seen).toEqual([]);
    });
});
