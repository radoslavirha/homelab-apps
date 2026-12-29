import type { AxiosRequestConfig } from 'axios';
import { StringUtils } from '@radoslavirha/utils';

/** An absolute URL: has a scheme, or is protocol-relative (`//host/path`). */
const ABSOLUTE_URL = /^([a-z][a-z\d+\-.]*:)?\/\//i;

/**
 * Where a request goes, split into what may be logged as it is and what has to be redacted first.
 *
 * A credential can sit in the query of the path (`/data?token=…`) just as well as in `params`, so
 * the address never holds a query, and {@link parameters} holds the parameters of both.
 */
export class RequestAddress {
    /** `baseURL` and path as axios joins them, without query and fragment. */
    public readonly url: string | undefined;

    /** The parameters written into the path together with `params`, as the upstream receives them. */
    public readonly parameters: unknown;

    public constructor(config: Pick<AxiosRequestConfig, 'baseURL' | 'url' | 'params'> = {}) {
        // A fragment is never sent.
        const [address, query] = RequestAddress.cut(RequestAddress.cut(RequestAddress.join(config), '#')[0], '?');

        this.url = address;
        this.parameters = StringUtils.isNotEmpty(query) ? RequestAddress.merge(new URLSearchParams(query), config.params) : config.params;
    }

    /**
     * Axios keeps `baseURL` and `url` apart on the config until the adapter runs, so `url` alone
     * would be a path without a host. An absolute `url` wins over `baseURL`, as in axios.
     */
    private static join({ baseURL, url }: Pick<AxiosRequestConfig, 'baseURL' | 'url'>): string | undefined {
        if (!StringUtils.isNotEmpty(url)) {
            return baseURL;
        }

        if (!StringUtils.isNotEmpty(baseURL) || ABSOLUTE_URL.test(url)) {
            return url;
        }

        return `${baseURL.replace(/\/+$/, '')}/${url.replace(/^\/+/, '')}`;
    }

    /** What stands before and after the first `separator`. */
    private static cut(text: string | undefined, separator: string): [string | undefined, string | undefined] {
        const position = text?.indexOf(separator) ?? -1;

        return position === -1 ? [text, undefined] : [text?.slice(0, position), text?.slice(position + 1)];
    }

    /** A name that occurs more than once becomes a list. */
    private static merge(written: URLSearchParams, params: Record<string, unknown> | undefined): Record<string, unknown> {
        const merged = new Map<string, unknown>(Object.entries(params ?? {}));

        for (const name of new Set(written.keys())) {
            const values = ([] as unknown[]).concat(written.getAll(name), merged.get(name) ?? []);
            merged.set(name, values.length === 1 ? values[0] : values);
        }

        return Object.fromEntries(merged);
    }
}
