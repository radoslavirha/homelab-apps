import { Inject, Injectable, Opts, ProviderScope, Scope } from '@tsed/di';
import { HttpProviderFactory, type HttpClient, type HttpInstanceRole } from '@radoslavirha/http-provider';
import { Logger } from '@radoslavirha/tsed-logger';
import type { AxiosInstance } from 'axios';
import { HTTP_CLIENT_LOG_SCOPE } from './attachRequestLogging.js';
import { ExternalApiEntrySchema, type ExternalApiEntry } from './externalApi.schema.js';
import type { ResolvedHttpLogConfig } from './logging.schema.js';
import { TokenRequestFailures } from './TokenRequestFailures.js';
import { UpstreamErrorTranslator } from './UpstreamErrorTranslator.js';
import { UpstreamRequestLogger } from './UpstreamRequestLogger.js';

/**
 * Ts.ED-injectable wrapper around `HttpProviderFactory`.
 *
 * Adds what the framework-agnostic core deliberately leaves out: outbound
 * request/response logging and failure translation. The logger is resolved from
 * the DI container — every API overrides the `Logger` token with its own
 * configured provider — so subclasses supply only configuration.
 *
 * @example
 * ```ts
 * // apis/<api>/src/providers/HttpProviderProvider.ts
 * @Injectable({ token: HttpProviderService, scope: ProviderScope.SINGLETON })
 * export class HttpProviderProvider extends HttpProviderService<ExternalApi> {
 *   constructor(configService: ConfigService) {
 *     super(configService.config.externalApis);
 *   }
 * }
 * ```
 *
 * Do not additionally decorate the subclass with a bare `@Injectable()` —
 * `@Injectable({ token })` already replaces this provider.
 */
@Injectable()
@Scope(ProviderScope.SINGLETON)
export class HttpProviderService<K extends string = string> {
    @Inject(Logger)
    protected readonly logger?: Logger;

    private factory?: HttpProviderFactory<K>;
    private readonly translated = new Set<K>();

    /**
     * @param externalApis Parsed `externalApis` configuration, normally straight
     *   off `ConfigService`. `@Opts`, so the DI container can construct the
     *   unconfigured provider with the build emitting `design:paramtypes`: it
     *   receives the provider options (none, so empty). `@Opts` scopes the class
     *   `INSTANCE`; the `@Scope` above runs after it and keeps it a singleton.
     */
    public constructor(@Opts protected readonly externalApis: Partial<Record<K, ExternalApiEntry>> = {}) {}

    /**
     * Returns the cached {@link HttpClient} for a configured external API.
     *
     * @throws when `key` has no entry in `externalApis`.
     */
    public get(key: K): HttpClient {
        // Built lazily: Ts.ED assigns injected properties after construction, so
        // the logger is not available yet in the constructor.
        this.factory ??= this.createFactory();

        const client = this.factory.get(key);

        if (!this.translated.has(key)) {
            // After auth/resilience, so a 401 reaches the auth retry untranslated.
            new UpstreamErrorTranslator(key).attach(client.raw as AxiosInstance);
            this.translated.add(key);
        }

        return client;
    }

    /**
     * Keys of the external APIs with a circuit breaker that is not closed, each once and sorted: the
     * breaker of the requests or, for `token-exchange`, the one of the token request.
     *
     * An API without a call so far, or without `resilience.circuitBreaker`, is left out. Report the
     * list on `/health` with a **non-critical** check: a third-party outage must degrade the report,
     * never remove this pod from Endpoints.
     */
    public degraded(): K[] {
        this.factory ??= this.createFactory();
        return this.factory.degraded();
    }

    private createFactory(): HttpProviderFactory<K> {
        // Parse each entry once here rather than per created instance, so no
        // schema work happens on the request path.
        const logging = new Map<string, ResolvedHttpLogConfig>(
            Object.entries(this.externalApis).map(([key, entry]) => [
                key,
                ExternalApiEntrySchema.parse(entry).logging
            ])
        );

        return new HttpProviderFactory<K>(this.externalApis, {
            onInstanceCreated: (instance, key, role) => {
                this.attachLogging(instance, key, role, logging);

                if (role === 'auth') {
                    TokenRequestFailures.attach(instance);
                }
            }
        });
    }

    /**
     * Attaches logging through the factory's pre-interceptor seam, so the log
     * observes a raw 401 before the auth retry recovers it.
     */
    private attachLogging(
        instance: AxiosInstance,
        key: K,
        role: HttpInstanceRole,
        logging: Map<string, ResolvedHttpLogConfig>
    ): void {
        const config = logging.get(key);

        if (!this.logger || !config) {
            return;
        }

        const name = role === 'auth' ? `${key}:auth` : key;

        new UpstreamRequestLogger(this.logger.child(`${HTTP_CLIENT_LOG_SCOPE}:${name}`), config, name).attach(instance);
    }
}
