import { Logger } from '@radoslavirha/tsed-logger';
import { PlatformTest } from '@tsed/platform-http/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CommandInjectorLogger } from './CommandInjectorLogger.js';

describe('CommandInjectorLogger', () => {
    let logger: Logger;
    let injectorLogger: CommandInjectorLogger;

    beforeEach(() => PlatformTest.create());
    beforeEach(() => {
        logger = PlatformTest.get<Logger>(Logger);
        // A plain class, not a provider: the runner builds it around the app's logger.
        injectorLogger = new CommandInjectorLogger(logger);
    });
    afterEach(() => vi.restoreAllMocks());
    afterEach(() => PlatformTest.reset());

    it('Should forward a message string at its level', () => {
        const warn = vi.spyOn(logger, 'warn').mockImplementation(() => undefined);

        injectorLogger.warn('Provider slow to load', 'ignored');

        expect(warn).toHaveBeenCalledExactlyOnceWith('Provider slow to load');
    });

    it('Should split a Ts.ED log object into its message and metadata', () => {
        const info = vi.spyOn(logger, 'info').mockImplementation(() => undefined);

        injectorLogger.info({ event: 'MONGO_CONNECTED', message: 'Connected', id: 'default' });

        expect(info).toHaveBeenCalledExactlyOnceWith('Connected', { event: 'MONGO_CONNECTED', id: 'default' });
    });

    it('Should use the fallback message for an object without one, and for anything else', () => {
        const error = vi.spyOn(logger, 'error').mockImplementation(() => undefined);

        injectorLogger.error({ event: 'BOOM' });
        injectorLogger.error(42);

        expect(error).toHaveBeenNthCalledWith(1, 'Ts.ED injector log line.', { event: 'BOOM' });
        expect(error).toHaveBeenNthCalledWith(2, 'Ts.ED injector log line.');
    });

    it('Should drop debug and trace', () => {
        const levels = (['debug', 'trace', 'info', 'warn', 'error'] as const).map((level) => vi.spyOn(logger, level));

        injectorLogger.debug();
        injectorLogger.trace();

        for (const spy of levels) {
            expect(spy).not.toHaveBeenCalled();
        }
    });
});
