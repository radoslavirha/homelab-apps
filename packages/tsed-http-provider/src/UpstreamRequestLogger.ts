import axios, { type AxiosInstance, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
import { CommonUtils, ObjectUtils } from '@radoslavirha/utils';
import { RedactionProfile } from '@radoslavirha/redaction';
import type { BaseLogger } from '@radoslavirha/tsed-logger';
import type { ResolvedHttpLogConfig } from './logging.schema.js';
import { RequestAddress } from './RequestAddress.js';

/** Redactable sections of an outbound exchange. */
type LogSection = 'headers' | 'query' | 'request' | 'response';

/** Content types whose bodies are safe to serialise into a log line. */
const TEXTUAL_CONTENT_TYPE =
    /^(text\/|application\/(json|xml|ld\+json|graphql|javascript|x-www-form-urlencoded))/i;

/** Placeholder logged in place of a non-textual (binary) payload. */
const BINARY_PLACEHOLDER = '[[ BINARY ]]';

interface LoggedRequestConfig extends InternalAxiosRequestConfig {
    _logStartedAt?: number;
    /** Marks the logger that captured this request. */
    _logOwner?: symbol;
    _logCaptured?: Partial<Record<LogSection, string>>;
}

interface LoggedError {
    name?: string;
    code?: string;
    message?: string;
    stack?: string;
    config?: LoggedRequestConfig;
    response?: AxiosResponse;
}

/**
 * Logs one line per outbound request, shaped like the inbound entries emitted by
 * `@radoslavirha/tsed-logger`'s `$onResponse`: `method`, `url`, `status` and
 * `duration`, plus the redacted `headers`, `query`, `request` and `response`.
 *
 * The **message** deliberately differs from inbound's `Request completed`: the
 * two would otherwise be indistinguishable in Grafana without also filtering on
 * `scope`. It names the direction and the transport, so a future non-HTTP client
 * (gRPC, MQTT) gets its own message rather than overloading this one.
 *
 * Values are sanitised through a {@link RedactionProfile} **before** reaching the
 * logger, which stays a pure transport. The profile is built once here — per
 * provider — because building a redactor checks and prepares its selectors, which
 * must not happen per request.
 *
 * Headers, query and payload are captured in the **request** interceptor rather
 * than read back off the response: axios runs `transformRequest` after the
 * interceptor chain, so by response time `config.data` has already been
 * serialised to a string and redaction could no longer reach into it. Capturing
 * early also records exactly what went on the wire, auth headers included.
 */
export class UpstreamRequestLogger {
    private readonly redaction: RedactionProfile<LogSection>;

    /**
     * Marks the configs captured by THIS logger. A rejection from another client's request
     * (e.g. the token-exchange call made inside the auth interceptor) also reaches
     * {@link logFailed}, carrying that client's config; it is logged by its own client.
     * The mark sits on the config, because the resilience adapter passes on a copy of it: comparing
     * object identity would take our own failures for another client's and log none of them.
     */
    private readonly owner: symbol;

    public constructor(
        private readonly logger: BaseLogger,
        private readonly config: ResolvedHttpLogConfig,
        private readonly providerKey: string
    ) {
        this.owner = Symbol(providerKey);
        this.redaction = new RedactionProfile<LogSection>({
            headers: config.headers,
            query: config.query,
            request: config.request,
            response: config.response
        });
    }

    /** Does nothing when the configuration switches the logging off. */
    public attach(instance: AxiosInstance): void {
        if (!ObjectUtils.isEnabled(this.config)) {
            return;
        }

        instance.interceptors.request.use((requestConfig: LoggedRequestConfig) => this.capture(requestConfig));
        instance.interceptors.response.use(
            (response) => this.logCompleted(response),
            (error: unknown) => this.logFailed(error)
        );
    }

    private capture(requestConfig: LoggedRequestConfig): LoggedRequestConfig {
        requestConfig._logOwner = this.owner;
        requestConfig._logCaptured = this.redaction.collect({
            headers: requestConfig.headers,
            query: new RequestAddress(requestConfig).parameters,
            request: requestConfig.data
        });
        requestConfig._logStartedAt = Date.now();

        return requestConfig;
    }

    private logCompleted(response: AxiosResponse): AxiosResponse {
        this.logger.info('Upstream HTTP request completed', {
            ...this.requestMeta(response.config),
            ...this.responseMeta(response)
        });

        return response;
    }

    private logFailed(error: unknown): Promise<never> {
        const failure = error as LoggedError;

        if (CommonUtils.notNil(failure.config) && failure.config._logOwner !== this.owner) {
            return Promise.reject(error);
        }

        if (axios.isCancel(error)) {
            // The caller gave up, which says nothing about the upstream. Same level and wording as
            // the inbound entry of a client that disconnects.
            this.logger.warn('Upstream HTTP request aborted', this.requestMeta(failure.config));

            return Promise.reject(error);
        }

        this.logger.error('Upstream HTTP request failed', {
            ...this.requestMeta(failure.config),
            ...this.responseMeta(failure.response),
            error_name: failure.name ?? failure.code,
            error_message: failure.message,
            ...(this.config.stack ? { error_stack: failure.stack } : {})
        });

        return Promise.reject(error);
    }

    private requestMeta(requestConfig: LoggedRequestConfig | undefined): Record<string, unknown> {
        const startedAt = requestConfig?._logStartedAt;

        return {
            provider: this.providerKey,
            method: requestConfig?.method?.toUpperCase(),
            url: new RequestAddress(requestConfig).url,
            duration: CommonUtils.isUndefined(startedAt) ? undefined : Date.now() - startedAt,
            ...requestConfig?._logCaptured
        };
    }

    private responseMeta(response: AxiosResponse | undefined): Record<string, unknown> {
        const meta: Record<string, unknown> = { status: response?.status };

        if (this.redaction.isEnabled('response')) {
            meta['response'] = UpstreamRequestLogger.isTextual(response)
                ? this.redaction.redact('response', response?.data)
                : BINARY_PLACEHOLDER;
        }

        return meta;
    }

    /**
     * Whether the payload is safe to serialise into a log line. Axios normalises header casing on
     * responses, but a bare object from a custom adapter may not, so both spellings are tried.
     */
    private static isTextual(response: AxiosResponse | undefined): boolean {
        const headers = response?.headers as Record<string, unknown> | undefined;
        const contentType = headers?.['content-type'] ?? headers?.['Content-Type'];

        return CommonUtils.isNil(contentType) || contentType === '' || TEXTUAL_CONTENT_TYPE.test(String(contentType));
    }
}
