import type { AxiosInstance } from 'axios';
import { UpstreamErrorTranslator } from './UpstreamErrorTranslator.js';

/** Attaches an {@link UpstreamErrorTranslator}, for a client that `HttpProviderService` did not build. */
export function attachErrorTranslation(instance: AxiosInstance, api: string): void {
    new UpstreamErrorTranslator(api).attach(instance);
}
