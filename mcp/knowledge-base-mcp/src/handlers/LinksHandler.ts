import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { KnowledgeBaseMapper } from '../mappers/KnowledgeBaseMapper.js';
import type { LinksInput } from '../models/LinksInput.js';
import type { LinksOutput } from '../models/LinksOutput.js';
import { KnowledgeBaseAccessService } from '../services/KnowledgeBaseAccessService.js';
import { LinkService } from '../services/LinkService.js';

@Injectable()
@Scope(ProviderScope.SINGLETON)
export class LinksHandler {
    public constructor(
        private readonly links: LinkService,
        private readonly mapper: KnowledgeBaseMapper,
        private readonly access: KnowledgeBaseAccessService
    ) {}

    /** The links of one document of the endpoint's knowledge base, as far as the caller may see them. */
    public async execute(input: LinksInput): Promise<LinksOutput> {
        const response = await this.links.links(input.id, input.metadata === true);

        return this.mapper.toLinks(response, await this.access.readableLinkIds());
    }
}
