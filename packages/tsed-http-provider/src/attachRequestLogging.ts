import type { AxiosInstance } from 'axios';
import type { BaseLogger } from '@radoslavirha/tsed-logger';
import type { ResolvedHttpLogConfig } from './logging.schema.js';
import { UpstreamRequestLogger } from './UpstreamRequestLogger.js';

/** Scope pinned on every outbound log line, mirroring inbound's `HTTP_REQUEST`. */
export const HTTP_CLIENT_LOG_SCOPE = 'HTTP_CLIENT';

/** Attaches an {@link UpstreamRequestLogger}, for a client that `HttpProviderService` did not build. */
export function attachRequestLogging(
    instance: AxiosInstance,
    logger: BaseLogger,
    config: ResolvedHttpLogConfig,
    providerKey: string
): void {
    new UpstreamRequestLogger(logger, config, providerKey).attach(instance);
}
