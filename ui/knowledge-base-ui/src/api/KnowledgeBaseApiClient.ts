import { classifyError, classifyResponse } from '@radoslavirha/react-runtime';
import type { DocumentsGetResponseDTO } from './dto/DocumentsGetResponseDTO.js';
import type { DocumentsFacetsGetResponseDTO } from './dto/DocumentsFacetsGetResponseDTO.js';
import type { DocumentsGraphGetResponseDTO } from './dto/DocumentsGraphGetResponseDTO.js';
import type { KnowledgeBasesGetResponseDTO } from './dto/KnowledgeBasesGetResponseDTO.js';
import type { GraphQuery } from './GraphQuery.js';
import type { KnowledgeBaseApiClientOptions } from './KnowledgeBaseApiClientOptions.js';

/** The read routes of knowledge-base-api the UI uses. */
export class KnowledgeBaseApiClient {
    public constructor(
        private readonly apiBaseURL: string,
        private readonly options: KnowledgeBaseApiClientOptions = {}
    ) {}

    /**
     * The answer to the first request of the app, as it is and reported to nobody. Sign-in reads from
     * it whether a token is accepted: the route needs a caller, and nothing more than that.
     */
    public checkAccess(): Promise<Response> {
        return this.send('/knowledge-bases', this.options.getAccessToken?.());
    }

    public async getKnowledgeBases(): Promise<KnowledgeBasesGetResponseDTO> {
        const body = await this.get<KnowledgeBasesGetResponseDTO>('/knowledge-bases');
        if (!Array.isArray(body?.knowledgeBases)) {
            throw new Error('Malformed response: missing knowledgeBases array');
        }
        return body;
    }

    public async getGraph(query: GraphQuery = {}): Promise<DocumentsGraphGetResponseDTO> {
        const body = await this.get<DocumentsGraphGetResponseDTO>(this.graphPath(query));
        if (!Array.isArray(body?.nodes) || !Array.isArray(body.links)) {
            throw new Error('Malformed response: missing nodes or links array');
        }
        return body;
    }

    /** The keys of the documents' `metadata` and `computed` fields in the knowledge bases (default: every one the caller may read), with their values. */
    public async getFacets(kb: readonly string[] = []): Promise<DocumentsFacetsGetResponseDTO> {
        const body = await this.get<DocumentsFacetsGetResponseDTO>(kb.length === 0 ? '/documents/facets' : `/documents/facets?${new URLSearchParams({ kb: kb.join(',') })}`);
        if (!Array.isArray(body?.facets)) {
            throw new Error('Malformed response: missing facets array');
        }
        return body;
    }

    /** One whole document; `kb` is the knowledge base's config id. */
    public async getDocument(kb: string, id: string): Promise<DocumentsGetResponseDTO> {
        const body = await this.get<DocumentsGetResponseDTO>(`/documents?${new URLSearchParams({ id, kb })}`);
        if (typeof body?.content !== 'string') {
            throw new Error('Malformed response: missing content');
        }
        return body;
    }

    private graphPath({ kb, include, around, depth, filter }: GraphQuery): string {
        const params = new URLSearchParams();
        if (kb?.length) {
            params.set('kb', kb.join(','));
        }
        if (include?.length) {
            params.set('include', include.join(','));
        }
        if (around) {
            params.set('around', around);
        }
        if (depth !== undefined) {
            params.set('depth', String(depth));
        }
        for (const entry of filter ?? []) {
            params.append('filter', entry);
        }
        const search = params.toString();
        return search ? `/documents/graph?${search}` : '/documents/graph';
    }

    private async get<T>(path: string): Promise<T> {
        const token = this.options.getAccessToken?.();

        let response: Response;
        try {
            response = await this.send(path, token);
        } catch (error) {
            this.options.onOutcome?.(classifyError());
            throw error;
        }
        this.options.onOutcome?.(classifyResponse(response));
        if (response.status === 401 && token) {
            this.options.onTokenRefused?.(token);
        }

        if (!response.ok) {
            throw new Error(`Request failed with ${response.status}: ${await response.text()}`);
        }
        return response.json() as Promise<T>;
    }

    private async send(path: string, token: string | undefined): Promise<Response> {
        const headers = new Headers();
        if (token) {
            headers.set('Authorization', `Bearer ${token}`);
        }
        return fetch(`${this.apiBaseURL}${path}`, { headers });
    }
}
