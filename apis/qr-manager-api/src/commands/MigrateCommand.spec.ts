import { Logger } from '@radoslavirha/tsed-logger';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MigrateCommand } from './MigrateCommand.js';

describe('MigrateCommand', () => {
    let command: MigrateCommand;
    let logger: Logger;

    beforeEach(PlatformTest.create);
    beforeEach(() => {
        logger = PlatformTest.get<Logger>(Logger);
        command = PlatformTest.get<MigrateCommand>(MigrateCommand);
    });
    afterEach(PlatformTest.reset);

    it('up logs that there are no migrations', async () => {
        expect.assertions(2);
        const info = vi.spyOn(logger, 'info');

        await expect(command.up()).resolves.toBeUndefined();

        expect(info).toHaveBeenCalledWith('No migrations yet.', { event: 'DB_MIGRATION' });
    });
});
