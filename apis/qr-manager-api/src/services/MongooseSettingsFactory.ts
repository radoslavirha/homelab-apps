import type { MongoConfig } from '@radoslavirha/tsed-mongoose';
import { ObjectUtils } from '@radoslavirha/utils';
import type { MongooseConnectionOptions } from '@tsed/mongoose';
import type { ConnectOptions } from 'mongoose';

/**
 * Turns the app's `mongodb` configuration into Ts.ED's `mongoose` setting, for both entry points:
 * the HTTP server (`index.ts`) and the command entry point (`cli.ts`), which overrides
 * `autoIndex`. A plain class: it runs before the injector is loaded.
 */
export class MongooseSettingsFactory {
    /** @returns `undefined` when MongoDB is disabled, so nothing connects. */
    public static create(mongodb: MongoConfig, overrides: ConnectOptions = {}): MongooseConnectionOptions[] | undefined {
        if (!ObjectUtils.isEnabled(mongodb)) {
            return undefined;
        }

        return [{
            id: 'default',
            url: mongodb.url,
            connectionOptions: { ...mongodb.connectionOptions, ...overrides }
        }];
    }
}
