import { type BaseLogger, Logger } from '@radoslavirha/tsed-logger';
import { CommonUtils } from '@radoslavirha/utils';
import { Inject, Injectable, ProviderScope, Scope } from '@tsed/di';
import { ConventionsQueryDTO } from '../endpoints/knowledge-base-api/dto/ConventionsQueryDTO.js';
import { KnowledgeBaseApiEndpoint } from '../endpoints/knowledge-base-api/KnowledgeBaseApiEndpoint.js';
import { McpEndpointService } from './McpEndpointService.js';

/** How long a link id is reused: a knowledge base can change its own in `kb.yaml`, without a restart here. */
const LINK_ID_TTL_MS = 5 * 60 * 1000;

interface CachedLinkId {
    readonly id: string;
    readonly expiresAt: number;
}

/**
 * Which knowledge bases the caller may read, by the link id a link names its knowledge base with.
 *
 * knowledge-base-api decides visibility by its caller, which is this server's own client, so it
 * cannot tell the person's reach; this server does, from the person's roles on each endpoint.
 * An endpoint's `kb` is the API's local handle; the link id comes from its `conventions`.
 */
@Injectable()
@Scope(ProviderScope.SINGLETON)
export class KnowledgeBaseAccessService {
    /** By `kb`. */
    private readonly linkIds = new Map<string, CachedLinkId>();
    private readonly log: BaseLogger;

    public constructor(
        private readonly api: KnowledgeBaseApiEndpoint,
        private readonly endpoint: McpEndpointService,
        @Inject(Logger) logger: Logger
    ) {
        this.log = logger.child('KB_ACCESS');
    }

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

        if (CommonUtils.notUndefined(known) && Date.now() < known.expiresAt) {
            return known.id;
        }

        try {
            const { id } = await this.api.conventions(CommonUtils.buildModelStrict(ConventionsQueryDTO, { kb }));

            this.linkIds.set(kb, { id, expiresAt: Date.now() + LINK_ID_TTL_MS });

            return id;
        } catch (error) {
            this.log.warn('Link id of a knowledge base could not be read; links into it are shown without title and metadata.', {
                event: 'KB_LINK_ID_UNREADABLE',
                knowledgeBase: kb,
                error: error instanceof Error ? error.message : String(error)
            });

            return undefined;
        }
    }
}
