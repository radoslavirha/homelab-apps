import { readFileSync } from 'node:fs';
import { ProviderScope, Scope, Service } from '@tsed/di';
import type pg from 'pg';
import type { DatabaseConfig } from '../../models/config/DatabaseConfig.js';
import { SslMode } from '../../models/config/SslMode.enum.js';
import { ConfigService } from '../../services/ConfigService.js';

/**
 * Where a session to the `knowledge_base` database connects: host, credentials, TLS and the
 * application name, from `database` in the configuration.
 *
 * Shared by the app's pool (`PostgresService`) and the migration session
 * (`PostgresMigrationsService`), so the `migrate up` command connects the way the server does
 * without importing the pool.
 */
@Service()
@Scope(ProviderScope.SINGLETON)
export class PostgresConnectionOptions {
    public constructor(private readonly configService: ConfigService) {}

    public client(): pg.ClientConfig {
        const db = this.configService.config.database;

        return {
            host: db.host,
            port: db.port,
            database: db.database,
            user: db.user,
            password: db.password,
            ssl: PostgresConnectionOptions.ssl(db),
            application_name: this.configService.api.service
        };
    }

    private static ssl(db: DatabaseConfig): pg.ClientConfig['ssl'] {
        switch (db.sslMode) {
            case SslMode.Disable:
                return false;
            case SslMode.Require:
                return { rejectUnauthorized: false };
            case SslMode.VerifyFull:
                return { rejectUnauthorized: true, ca: readFileSync(db.caFile!, 'utf-8') };
        }
    }
}
