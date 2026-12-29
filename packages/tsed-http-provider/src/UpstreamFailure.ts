import { Exception } from '@tsed/exceptions';
import axios, { type AxiosResponse } from 'axios';
import { TokenRequestFailures } from './TokenRequestFailures.js';

/**
 * Why a call to an external API failed, read from whatever the `catch` around it got.
 *
 * ```ts
 * catch (error) {
 *   if (new UpstreamFailure(error).status === 404) throw new NotFound(...);
 *   throw error;
 * }
 * ```
 *
 * An error that is no failed call answers `undefined` and `false`, so no check is needed before.
 */
export class UpstreamFailure {
    /** Status of the answer; `undefined` when there was none: a timeout, an open circuit, a network error. */
    public readonly status: number | undefined;

    /** Body of the answer, as the client parsed it. It is the upstream's text: do not pass it on unread. */
    public readonly body: unknown;

    /**
     * Whether the request for the token failed, so that the call itself was never sent.
     * {@link status} and {@link body} are then the answer of the token endpoint.
     */
    public readonly tokenRequestFailed: boolean;

    public constructor(error: unknown) {
        const origin: unknown = error instanceof Exception ? error.origin : error;
        const response: AxiosResponse<unknown> | undefined = axios.isAxiosError(origin) ? origin.response : undefined;

        this.status = response?.status;
        this.body = response?.data;
        this.tokenRequestFailed = TokenRequestFailures.has(origin);
    }
}
