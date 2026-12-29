import { Inject } from '@tsed/di';
import type { HttpClient } from '@radoslavirha/http-provider';
import { HttpProviderService } from './HttpProviderService.js';

/**
 * Injects the {@link HttpClient} for one configured external API.
 *
 * Built on Ts.ED's `@Inject(token, transform)`, so it resolves through the
 * container like any other dependency — there is no hidden service locator.
 *
 * @example
 * ```ts
 * @Injectable()
 * @Scope(ProviderScope.SINGLETON)
 * export class CatalogEndpoint {
 *   @InjectHttpClient(ExternalApi.Catalog)
 *   private readonly client!: HttpClient;
 *
 *   public async fetchItem(sku: string): Promise<CatalogItemDTO> {
 *     const item = await this.client.get<object>('/items', { params: { sku } });
 *     return Serializer.deserialize(item, CatalogItemDTO);
 *   }
 * }
 * ```
 *
 * @param api Key of the external API, as configured under `externalApis`.
 */
export function InjectHttpClient<K extends string>(api: K): PropertyDecorator {
    return Inject(
        HttpProviderService,
        (service: HttpProviderService<K>): HttpClient => service.get(api)
    ) as PropertyDecorator;
}
