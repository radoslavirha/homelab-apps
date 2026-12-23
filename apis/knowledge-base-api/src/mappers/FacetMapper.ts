import { CommonUtils, MappingUtils } from '@radoslavirha/utils';
import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { DocumentsFacetsGetResponse } from '../models/DocumentsFacetsGetResponse.js';
import { Facet } from '../models/Facet.js';
import { FacetValue } from '../models/FacetValue.js';
import { FacetValueDTO } from '../storage/postgres/dto/FacetValueDTO.js';

/** The values of one key between the rows the index counts and the facet the API lists. */
@Injectable()
@Scope(ProviderScope.SINGLETON)
export class FacetMapper extends MappingUtils {
    public toResponse(facets: Facet[]): DocumentsFacetsGetResponse {
        return CommonUtils.buildModelStrict(DocumentsFacetsGetResponse, { facets });
    }

    /** `values` is what the key's rows are listed as; null when the key has too many to list. */
    public toModel(source: string, key: string, distinct: number, values: readonly FacetValueDTO[] | null): Facet {
        return CommonUtils.buildModelStrict(Facet, {
            source,
            key,
            distinct,
            values: CommonUtils.isNull(values)
                ? null
                : values.map((row) => CommonUtils.buildModelStrict(FacetValue, { value: row.value, documents: row.count }))
        });
    }

    /** The rows of the facet's listed values; none when it lists none. */
    public toDTOs(facet: Facet): FacetValueDTO[] {
        return (facet.values ?? []).map((entry) => CommonUtils.buildModelStrict(FacetValueDTO, {
            source: facet.source,
            key: facet.key,
            value: entry.value,
            count: entry.documents
        }));
    }
}
