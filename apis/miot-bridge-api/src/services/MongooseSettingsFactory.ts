import type { MongooseConnectionOptions } from '@tsed/mongoose';
import type { ConnectOptions } from 'mongoose';
import type { ConfigModel } from '../models/config/ConfigModel.js';

/**
 * Turns the app's `mongodb` configuration into Ts.ED's `mongoose` setting, for both entry points:
 * the HTTP server (`index.ts`) and the command entry point (`cli.ts`), which overrides
 * `autoIndex`. A plain class: it runs before the injector is loaded.
 */
export class MongooseSettingsFactory {
    public static create(mongodb: ConfigModel['mongodb'], overrides: ConnectOptions = {}): MongooseConnectionOptions[] {
        return [{
            id: 'default',
            url: mongodb.url,
            connectionOptions: { ...mongodb.connectionOptions, ...overrides }
        }];
    }
}
