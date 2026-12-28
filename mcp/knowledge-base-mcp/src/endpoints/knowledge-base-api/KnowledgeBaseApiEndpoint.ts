import { Serializer } from '@radoslavirha/tsed-common';
import { InjectHttpClient, type HttpClient, type HttpRequestOptions } from '@radoslavirha/tsed-http-provider';
import { ArrayUtils } from '@radoslavirha/utils';
import { ProviderScope, Scope, Service } from '@tsed/di';
import { ExternalApi } from '../../models/config/ExternalApi.enum.js';
import { ConventionsQueryDTO } from './dto/ConventionsQueryDTO.js';
import { ConventionsResponseDTO } from './dto/ConventionsResponseDTO.js';
import { DocumentDeleteRequestDTO } from './dto/DocumentDeleteRequestDTO.js';
import { DocumentDeleteResponseDTO } from './dto/DocumentDeleteResponseDTO.js';
import { DocumentLinksQueryDTO } from './dto/DocumentLinksQueryDTO.js';
import { DocumentLinksResponseDTO } from './dto/DocumentLinksResponseDTO.js';
import { DocumentListQueryDTO } from './dto/DocumentListQueryDTO.js';
import { DocumentListResponseDTO } from './dto/DocumentListResponseDTO.js';
import { DocumentQueryDTO } from './dto/DocumentQueryDTO.js';
import { DocumentResponseDTO } from './dto/DocumentResponseDTO.js';
import { DocumentWriteRequestDTO } from './dto/DocumentWriteRequestDTO.js';
import { DocumentWriteResponseDTO } from './dto/DocumentWriteResponseDTO.js';
import { DocumentsGraphQueryDTO } from './dto/DocumentsGraphQueryDTO.js';
import { DocumentsGraphResponseDTO } from './dto/DocumentsGraphResponseDTO.js';
import { DocumentsImpactQueryDTO } from './dto/DocumentsImpactQueryDTO.js';
import { DocumentsImpactResponseDTO } from './dto/DocumentsImpactResponseDTO.js';
import { SearchQueryDTO } from './dto/SearchQueryDTO.js';
import { SearchResponseDTO } from './dto/SearchResponseDTO.js';
import { SkillFileQueryDTO } from './dto/SkillFileQueryDTO.js';
import { SkillFileResponseDTO } from './dto/SkillFileResponseDTO.js';
import { SkillsQueryDTO } from './dto/SkillsQueryDTO.js';
import { SkillsResponseDTO } from './dto/SkillsResponseDTO.js';

const SEARCH_PATH = '/search';
const DOCUMENTS_PATH = '/documents';
const DOCUMENTS_LIST_PATH = '/documents/list';
const DOCUMENTS_LINKS_PATH = '/documents/links';
const DOCUMENTS_GRAPH_PATH = '/documents/graph';
const DOCUMENTS_IMPACT_PATH = '/documents/impact';
const CONVENTIONS_PATH = '/conventions';
const SKILLS_PATH = '/skills';
const SKILLS_FILE_PATH = '/skills/file';

/** Names the person a write is for; the API puts it in the commit. The caller is this server. */
const ON_BEHALF_OF_HEADER = 'On-Behalf-Of';

/**
 * knowledge-base-api's routes. Base URL, auth, timeouts, retries and the circuit breaker come
 * from `externalApis.KNOWLEDGE_BASE_API`.
 *
 * Reads retry (`search`, `document`, `list`, `links`, `graph`, `impact`, `conventions`); writes go upstream once. A write that failed may still have committed (GitHub
 * committed, then the API's answer was lost), and its replay would come back `409` or `404` for
 * a write that succeeded. The tools tell the agent to read before retrying instead.
 *
 * Auth is http-provider's `token-exchange`: a `client_credentials` token for `knowledge-base-mcp`,
 * cached until the API answers `401`, then fetched again and the call retried once. With
 * 10-minute tokens that is one refused call per token lifetime, and no refresh code here.
 *
 * @see https://github.com/radoslavirha/homelab-apps/blob/main/apis/knowledge-base-api/README.md
 */
@Service()
@Scope(ProviderScope.SINGLETON)
export class KnowledgeBaseApiEndpoint {
    @InjectHttpClient(ExternalApi.KnowledgeBaseApi)
    private readonly client!: HttpClient;

    public async search(query: SearchQueryDTO): Promise<SearchResponseDTO> {
        const response = await this.client.get<object>(SEARCH_PATH, { params: KnowledgeBaseApiEndpoint.params(query, SearchQueryDTO) });

        return Serializer.deserialize(response, SearchResponseDTO);
    }

    public async document(query: DocumentQueryDTO): Promise<DocumentResponseDTO> {
        const response = await this.client.get<object>(DOCUMENTS_PATH, { params: KnowledgeBaseApiEndpoint.params(query, DocumentQueryDTO) });

        return Serializer.deserialize(response, DocumentResponseDTO);
    }

    public async list(query: DocumentListQueryDTO): Promise<DocumentListResponseDTO> {
        const response = await this.client.get<object>(DOCUMENTS_LIST_PATH, { params: KnowledgeBaseApiEndpoint.params(query, DocumentListQueryDTO) });

        return Serializer.deserialize(response, DocumentListResponseDTO);
    }

    public async links(query: DocumentLinksQueryDTO): Promise<DocumentLinksResponseDTO> {
        const response = await this.client.get<object>(DOCUMENTS_LINKS_PATH, { params: KnowledgeBaseApiEndpoint.params(query, DocumentLinksQueryDTO) });

        return Serializer.deserialize(response, DocumentLinksResponseDTO);
    }

    public async graph(query: DocumentsGraphQueryDTO): Promise<DocumentsGraphResponseDTO> {
        const response = await this.client.get<object>(DOCUMENTS_GRAPH_PATH, { params: KnowledgeBaseApiEndpoint.params(query, DocumentsGraphQueryDTO) });

        return Serializer.deserialize(response, DocumentsGraphResponseDTO);
    }

    public async impact(query: DocumentsImpactQueryDTO): Promise<DocumentsImpactResponseDTO> {
        const response = await this.client.get<object>(`${DOCUMENTS_IMPACT_PATH}?${KnowledgeBaseApiEndpoint.repeatedKeys(query, DocumentsImpactQueryDTO)}`);

        return Serializer.deserialize(response, DocumentsImpactResponseDTO);
    }

    public async conventions(query: ConventionsQueryDTO): Promise<ConventionsResponseDTO> {
        const response = await this.client.get<object>(CONVENTIONS_PATH, { params: KnowledgeBaseApiEndpoint.params(query, ConventionsQueryDTO) });

        return Serializer.deserialize(response, ConventionsResponseDTO);
    }

    public async skills(query: SkillsQueryDTO): Promise<SkillsResponseDTO> {
        const response = await this.client.get<object>(SKILLS_PATH, { params: KnowledgeBaseApiEndpoint.params(query, SkillsQueryDTO) });

        return Serializer.deserialize(response, SkillsResponseDTO);
    }

    public async skillFile(query: SkillFileQueryDTO): Promise<SkillFileResponseDTO> {
        const response = await this.client.get<object>(SKILLS_FILE_PATH, { params: KnowledgeBaseApiEndpoint.params(query, SkillFileQueryDTO) });

        return Serializer.deserialize(response, SkillFileResponseDTO);
    }

    /** A write is one commit. A refusal (`409`) carries the current document in its error body. */
    public async writeDocument(request: DocumentWriteRequestDTO, onBehalfOf: string): Promise<DocumentWriteResponseDTO> {
        const response = await this.client.put<object>(DOCUMENTS_PATH, Serializer.serialize(request, DocumentWriteRequestDTO), KnowledgeBaseApiEndpoint.write(onBehalfOf));

        return Serializer.deserialize(response, DocumentWriteResponseDTO);
    }

    public async deleteDocument(request: DocumentDeleteRequestDTO, onBehalfOf: string): Promise<DocumentDeleteResponseDTO> {
        // `delete` takes no body; the API's DELETE does.
        const response = await this.client.request<object>({
            method: 'DELETE',
            url: DOCUMENTS_PATH,
            body: Serializer.serialize(request, DocumentDeleteRequestDTO),
            ...KnowledgeBaseApiEndpoint.write(onBehalfOf)
        });

        return Serializer.deserialize(response, DocumentDeleteResponseDTO);
    }

    /** Options for a write: the person it is for, and no retry (see the class comment). */
    private static write(username: string): HttpRequestOptions {
        return { headers: { [ON_BEHALF_OF_HEADER]: username }, retry: false };
    }

    /** A query DTO as query-string parameters; an unset optional field is left out. */
    private static params<T extends object>(query: T, type: new () => T): Record<string, unknown> {
        return Serializer.serialize(query, type) as Record<string, unknown>;
    }

    /**
     * A query DTO that holds a list, as a query string that repeats the key (`id=a&id=b`), the only form the API reads.
     * As `params` the HTTP client would write `id[]=a`.
     */
    private static repeatedKeys<T extends object>(query: T, type: new () => T): string {
        const entries = Object.entries(KnowledgeBaseApiEndpoint.params(query, type))
            .flatMap(([key, value]) => ArrayUtils.toArray(value).map((item) => [key, String(item)]));

        return new URLSearchParams(entries).toString();
    }
}
