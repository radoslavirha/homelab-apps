import { CommonUtils } from '@radoslavirha/utils';
import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { ConventionsQueryDTO } from '../endpoints/knowledge-base-api/dto/ConventionsQueryDTO.js';
import { KnowledgeBaseApiEndpoint } from '../endpoints/knowledge-base-api/KnowledgeBaseApiEndpoint.js';
import { McpEndpointService } from './McpEndpointService.js';

/**
 * Which knowledge bases the caller may read, by the link id a link names its knowledge base with.
 *
 * knowledge-base-api decides visibility by its caller, which is this server's own client, so it
 * cannot tell the person's reach; this server does, from the person's roles on each endpoint.
 * An endpoint's `kb` is the API's local handle, a link names a knowledge base by its link id, and the
 * link id of a knowledge base comes from its `conventions`.
 */
@Injectable()
@Scope(ProviderScope.SINGLETON)
export class KnowledgeBaseAccessService {
    /** Link id by `kb`, once learned; a link id does not change while the server runs. */
    private readonly linkIds = new Map<string, string>();

    public constructor(
        private readonly api: KnowledgeBaseApiEndpoint,
        private readonly endpoint: McpEndpointService
    ) {}

    /**
     * Link ids of the knowledge bases the caller holds the reader role on. Fails closed: a knowledge base
     * whose link id cannot be learned is left out, so what links into it is shown without its title.
     */
    public async readableLinkIds(): Promise<Set<string>> {
        const ids = await Promise.all(this.endpoint.readableKnowledgeBases().map((kb) => this.linkId(kb)));

        return new Set(ids.filter((id): id is string => CommonUtils.notUndefined(id)));
    }

    private async linkId(kb: string): Promise<string | undefined> {
        const known = this.linkIds.get(kb);

        if (CommonUtils.notUndefined(known)) {
            return known;
        }

        try {
            const { id } = await this.api.conventions(CommonUtils.buildModelStrict(ConventionsQueryDTO, { kb }));

            this.linkIds.set(kb, id);

            return id;
        } catch {
            return undefined;
        }
    }
}
