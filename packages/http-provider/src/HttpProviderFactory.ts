import axios, {
    type AxiosAdapter,
    type AxiosInstance,
    type InternalAxiosRequestConfig
} from 'axios';
import { createResiliencePolicy, type CircuitStateLike, type ResiliencePolicy } from '@radoslavirha/resilience';
import { CommonUtils } from '@radoslavirha/utils';
import { AuthStrategy } from './schemas/auth.schema.js';
import {
    HttpProviderEntrySchema,
    type HttpProviderEntry,
    type ResolvedHttpProviderEntry
} from './schemas/provider.schema.js';
import type { TransportConfig } from './schemas/transport.schema.js';
import { ApiKeyStrategy } from './strategies/ApiKeyStrategy.js';
import { JwtSelfSignedStrategy } from './strategies/JwtSelfSignedStrategy.js';
import { KubernetesServiceAccountStrategy } from './strategies/KubernetesServiceAccountStrategy.js';
import { NoAuthStrategy } from './strategies/NoAuthStrategy.js';
import { TokenExchangeStrategy } from './strategies/TokenExchangeStrategy.js';
import type { IAuthStrategy } from './strategies/IAuthStrategy.js';
import { AxiosHttpClient } from './client/AxiosHttpClient.js';
import type { HttpClient, HttpMethod } from './client/HttpClient.js';
import type { RetryRequestConfig } from './client/RetryRequestConfig.js';
import { applyTransport } from './utils/applyTransport.js';

interface RetriableRequestConfig extends InternalAxiosRequestConfig {
    _retried?: boolean;
    _authGeneration?: number;
}

interface PolicyRequestConfig extends InternalAxiosRequestConfig, Pick<RetryRequestConfig, '_retry'> {
    _resilienceBaseAdapter?: AxiosAdapter;
}

/**
 * Methods `resilience.retry` replays unless the call says otherwise: the ones RFC 9110 §9.2.2
 * defines as idempotent, plus `QUERY`. `POST` and `PATCH` are left out, since a request that
 * failed may still have taken effect, and sending it again would be a second write.
 */
const RETRIED_METHODS: ReadonlySet<HttpMethod> = new Set<HttpMethod>(['GET', 'HEAD', 'OPTIONS', 'QUERY', 'PUT', 'DELETE']);

/** The call's own {@link HttpRequestOptions.retry}, else whether its method is idempotent. */
function mayRetry(config: PolicyRequestConfig): boolean {
    return config._retry ?? RETRIED_METHODS.has((config.method ?? 'GET').toUpperCase() as HttpMethod);
}

/**
 * A transient HTTP failure that retry/circuit-breaker policies should act on:
 * a configured 5xx-style status, or a network error (no response, or a 2xx whose body never
 * arrived in full — a complete 2xx does not reject). Cancellations (our own timeout / an aborted caller signal) are excluded.
 */
function isRetriableHttpError(error: unknown, statusCodes: number[]): boolean {
    if (!axios.isAxiosError(error) || error.code === 'ERR_CANCELED') {
        return false;
    }
    const status = error.response?.status;
    if (CommonUtils.notUndefined(status) && (status < 200 || status >= 300)) {
        return statusCodes.includes(status);
    }
    return true;
}

/** Which client an {@link HttpProviderFactoryOptions.onInstanceCreated} call refers to. */
export type HttpInstanceRole = 'client' | 'auth';

/** Construction-time hooks that cannot come from JSON configuration. */
export interface HttpProviderFactoryOptions<K extends string = string> {
    /**
     * Called for each newly created `AxiosInstance`, **before** this factory
     * attaches its own auth and resilience interceptors.
     *
     * Ordering matters: axios runs response interceptors in registration order,
     * so anything registered here observes a raw failure before the 401 auth
     * handler can recover it. That is the seam integrations use to add
     * cross-cutting behaviour — logging, tracing, metrics — without this package
     * having to know about any of it.
     *
     * @param role `'client'` for the provider itself, `'auth'` for the internal
     *   client used by the token-exchange strategy.
     */
    onInstanceCreated?: (instance: AxiosInstance, key: K, role: HttpInstanceRole) => void;
}

export class HttpProviderFactory<K extends string> {
    private readonly clients = new Map<K, HttpClient>();
    private readonly breakerStates = new Map<K, CircuitStateLike>();
    private readonly authBreakerStates = new Map<K, CircuitStateLike>();
    private readonly config: Partial<Record<K, HttpProviderEntry>>;
    private readonly onInstanceCreated: HttpProviderFactoryOptions<K>['onInstanceCreated'];

    public constructor(
        config: Partial<Record<K, HttpProviderEntry>>,
        options: HttpProviderFactoryOptions<K> = {}
    ) {
        this.config = config;
        this.onInstanceCreated = options.onInstanceCreated;
    }

    /**
     * Returns the cached {@link HttpClient} for a configured provider.
     *
     * @throws when `key` has no entry in the configuration.
     */
    public get(key: K): HttpClient {
        const existing = this.clients.get(key);
        if (existing) return existing;

        const entry = this.config[key];
        if (!entry) {
            throw new Error(`HTTP provider "${key}" is not configured`);
        }

        const client = new AxiosHttpClient(this.createInstance(entry, key));
        this.clients.set(key, client);
        return client;
    }

    /**
     * Circuit breakers for the providers created so far, keyed by provider key.
     *
     * Clients are built lazily by {@link get}, so a provider that has never been used has
     * no entry here — and a provider configured without `resilience.circuitBreaker` never
     * will. Callers must treat a missing key as "no signal", not as a failure.
     *
     * Intended for reporting, not control: feed an entry to `breakerCheck` from
     * `@radoslavirha/health` to surface an upstream's state on `/health` without issuing a
     * single extra request.
     *
     * The token endpoint of a `token-exchange` provider has a breaker of its own, see
     * {@link authBreakers}.
     */
    public breakers(): ReadonlyMap<K, CircuitStateLike> {
        return this.breakerStates;
    }

    /**
     * Circuit breakers of the token requests, keyed by the key of the provider they serve.
     *
     * Only `token-exchange` providers with `resilience.circuitBreaker` have one, once built by
     * {@link get}. A failing token endpoint fails every call of its provider without the
     * request being sent, so the breaker in {@link breakers} stays closed: read both to know
     * whether the upstream can be reached.
     */
    public authBreakers(): ReadonlyMap<K, CircuitStateLike> {
        return this.authBreakerStates;
    }

    /**
     * Parses the raw entry so every Zod default (auth token paths, transports,
     * retriable statuses, resilience) is resolved in one place rather than
     * hand-applied here. Parsing is idempotent, so an entry that already went
     * through `HttpProvidersConfigSchema` at config load passes untouched.
     */
    private createInstance(rawEntry: HttpProviderEntry, key: K): AxiosInstance {
        const entry: ResolvedHttpProviderEntry = HttpProviderEntrySchema.parse(rawEntry);
        const transport = this.resolveTransport(entry);
        // On a redirect to another origin axios drops `Authorization` by itself, but no other
        // header: a key in `X-Api-Key` would go along.
        const instance = axios.create({
            baseURL: entry.baseURL,
            sensitiveHeaders: transport?.headers?.map((header) => header.name)
        });

        // Before auth/resilience, so integrations see raw failures first.
        this.onInstanceCreated?.(instance, key, 'client');

        const strategy = this.createStrategy(entry, key);

        if (transport) {
            this.attachAuthInterceptor(instance, strategy, transport);
        }

        this.configureResilience(instance, entry, key, this.breakerStates);

        return instance;
    }

    /**
     * Builds the client used by {@link TokenExchangeStrategy} to call the auth
     * endpoint. It carries the same resilience policy as the provider itself —
     * an auth endpoint fails like any other dependency, and a hanging token call
     * would otherwise stall every request waiting behind it.
     *
     * @param sensitiveHeaders the configured headers of the token request, not sent on to
     *   another origin by a redirect.
     */
    private createAuthClient(entry: ResolvedHttpProviderEntry, key: K, sensitiveHeaders: string[] | undefined): AxiosInstance {
        const client = axios.create({ sensitiveHeaders });

        this.onInstanceCreated?.(client, key, 'auth');
        this.configureResilience(client, entry, key, this.authBreakerStates);

        return client;
    }

    /**
     * Routes every request through a cockatiel resilience policy (retry +
     * circuit breaker + timeout) when `resilience` is configured. Retry applies
     * only to a request {@link mayRetry} allows; the others run once, still
     * under the breaker and timeout.
     *
     * The policy wraps the resolved axios **adapter** (the network call) via a
     * request interceptor, so it composes with auth interceptors and survives a
     * later `instance.defaults.adapter` swap. The timeout's `AbortSignal` is
     * threaded into the adapter and derived from the caller's signal, so both a
     * timeout and request-lifecycle cancellation abort the underlying call.
     *
     * @param key the provider the policy's circuit breaker is retained for.
     * @param states where to retain it: the provider and its auth client share the key, so
     *   each has a map of its own.
     */
    private configureResilience(
        instance: AxiosInstance,
        entry: ResolvedHttpProviderEntry,
        key: K,
        states: Map<K, CircuitStateLike>
    ): void {
        const resilience = entry.resilience;

        if (!resilience) {
            return;
        }

        const retriableStatusCodes = entry.retriableStatusCodes;
        const policy = createResiliencePolicy(resilience, {
            shouldHandle: (error) => isRetriableHttpError(error, retriableStatusCodes)
        });

        // Retained so callers can read the breaker's state. It is the cheapest signal
        // there is about an external dependency — it comes from real traffic, so it
        // costs no extra request and cannot raise a false alarm while idle.
        if (policy.breaker) {
            states.set(key, policy.breaker);
        }

        instance.interceptors.request.use((requestConfig: InternalAxiosRequestConfig) => {
            this.wrapAdapterWithPolicy(instance, requestConfig, policy);
            return requestConfig;
        });
    }

    /**
     * Replaces the request's adapter with a policy-wrapped version of whatever
     * adapter axios would otherwise use, resolved at request time. The caller's
     * signal becomes the policy's parent signal; cockatiel derives the timeout
     * signal from it and forwards the combined signal to the adapter.
     *
     * The 401 handler below replays the request config through
     * `instance.request()`, so this interceptor runs a second time. The
     * unwrapped adapter is therefore memoised on the config and always used as
     * the wrap target — wrapping the *previous* wrapper instead would nest the
     * policies, multiplying retry attempts and double-counting breaker failures.
     */
    private wrapAdapterWithPolicy(
        instance: AxiosInstance,
        requestConfig: PolicyRequestConfig,
        policy: ResiliencePolicy
    ): void {
        const baseAdapter = requestConfig._resilienceBaseAdapter
            ?? axios.getAdapter(requestConfig.adapter ?? instance.defaults.adapter);
        const parentSignal = requestConfig.signal as AbortSignal | undefined;

        requestConfig._resilienceBaseAdapter = baseAdapter;
        requestConfig.adapter = async (config: PolicyRequestConfig) => {
            try {
                return await policy.execute((signal) => baseAdapter({ ...config, signal }), parentSignal, { retry: mayRetry(config) });
            } catch (error) {
                // The policy's own rejections (timeout, open circuit) are not AxiosErrors and carry
                // no `config`; attach it so the interceptors downstream can still tell which request failed.
                if (error instanceof Error && CommonUtils.isUndefined((error as { config?: unknown }).config)) {
                    Object.defineProperty(error, 'config', { value: config, enumerable: false, configurable: true, writable: true });
                }
                throw error;
            }
        };
    }

    private createStrategy(entry: ResolvedHttpProviderEntry, key: K): IAuthStrategy {
        const auth = entry.auth;
        if (!auth || !('strategy' in auth) || !auth.strategy || auth.strategy === AuthStrategy.None) {
            return new NoAuthStrategy();
        }
        if (auth.strategy === AuthStrategy.KubernetesServiceAccount) {
            return new KubernetesServiceAccountStrategy(auth);
        }
        if (auth.strategy === AuthStrategy.TokenExchange) {
            const headerNames = auth.request.headers?.map((header) => header.name);
            return new TokenExchangeStrategy(auth, this.createAuthClient(entry, key, headerNames));
        }
        if (auth.strategy === AuthStrategy.JwtSelfSigned) {
            return new JwtSelfSignedStrategy(auth);
        }
        if (auth.strategy === AuthStrategy.ApiKey) {
            return new ApiKeyStrategy(auth);
        }
        return new NoAuthStrategy();
    }

    private resolveTransport(entry: ResolvedHttpProviderEntry): TransportConfig | undefined {
        const auth = entry.auth;
        if (!auth) return undefined;
        if ('transport' in auth) return auth.transport as TransportConfig | undefined;
        return undefined;
    }

    private attachAuthInterceptor(
        instance: AxiosInstance,
        strategy: IAuthStrategy,
        transport: TransportConfig
    ): void {
        // Bumped on every 401-driven invalidation. A 401 only invalidates when the request was sent
        // under the current generation; a stale one joins the refresh a sibling already started.
        let generation = 0;

        instance.interceptors.request.use(async (config: InternalAxiosRequestConfig) => {
            (config as RetriableRequestConfig)._authGeneration = generation;
            const credentials = await strategy.getCredentials();
            try {
                applyTransport(config, transport, credentials);
            } catch (error) {
                // Credentials the transport rejects (blank/absent) never reach the wire, so no 401
                // would ever invalidate them — drop them so the next request re-fetches.
                strategy.invalidate();
                throw error;
            }
            return config;
        });

        instance.interceptors.response.use(
            (response) => response,
            async (error: unknown) => {
                const axiosError = error as { response?: { status?: number }; config?: RetriableRequestConfig };
                // Only a request this interceptor tagged is the provider's own; a 401 from the token
                // endpoint reaches here untagged (axios chains request-interceptor rejections into
                // response interceptors) and must not be replayed.
                if (
                    axiosError.response?.status === 401 &&
                    axiosError.config &&
                    CommonUtils.notUndefined(axiosError.config._authGeneration) &&
                    !axiosError.config._retried
                ) {
                    axiosError.config._retried = true;
                    if (axiosError.config._authGeneration === generation) {
                        generation += 1;
                        strategy.invalidate();
                    }
                    return instance.request(axiosError.config);
                }
                return Promise.reject(error);
            }
        );
    }
}
