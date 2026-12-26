import { BadGateway, Exception, GatewayTimeout, ServiceUnavailable } from '@tsed/exceptions';
import { isBrokenCircuitError, isTaskCancelledError } from '@radoslavirha/resilience';
import { CommonUtils } from '@radoslavirha/utils';
import axios, { type AxiosInstance } from 'axios';

/**
 * Translates transport failures into the HTTP status that describes *this*
 * service's situation — an unreachable dependency is our 502, never a
 * pass-through of the upstream's code.
 *
 * Attached **after** the factory's auth interceptor, not through the
 * `onInstanceCreated` seam: that seam runs first, so a `401` would be converted
 * into a `BadGateway` before the auth retry ever saw it.
 *
 * The original error is kept as `origin`, so a caller that cares about the
 * upstream status can still narrow:
 *
 * ```ts
 * catch (error) {
 *   if (error.origin?.response?.status === 404) throw new NotFound(...);
 *   throw error;
 * }
 * ```
 *
 * Its message is not part of the new one: that one reaches our own client, and the
 * original can name an internal host and port. `attachRequestLogging` logs it.
 */
export function attachErrorTranslation(instance: AxiosInstance, api: string): void {
    instance.interceptors.response.use(
        (response) => response,
        (error: unknown) => Promise.reject(toHttpException(error, api))
    );
}

function toHttpException(error: unknown, api: string): Error {
    // A replayed request (auth retry) already ran this interceptor; don't wrap its result again.
    if (error instanceof Exception) {
        return error;
    }

    if (isBrokenCircuitError(error)) {
        return withOrigin(new ServiceUnavailable(`External API ${api} is unavailable (circuit open).`), error);
    }

    if (isTaskCancelledError(error)) {
        return withOrigin(new GatewayTimeout(`External API ${api} did not respond in time.`), error);
    }

    const status = axios.isAxiosError(error) ? error.response?.status : undefined;
    const detail = CommonUtils.isUndefined(status) ? 'could not be reached' : `responded with ${status}`;

    return withOrigin(new BadGateway(`External API ${api} ${detail}.`), error);
}

/** Sets `origin` directly: passed to the constructor, Ts.ED appends its message to the exception's. */
function withOrigin(exception: Exception, origin: unknown): Exception {
    exception.origin = origin;

    return exception;
}
