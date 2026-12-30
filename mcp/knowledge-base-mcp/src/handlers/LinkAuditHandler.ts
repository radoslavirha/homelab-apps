import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { KnowledgeBaseMapper } from '../mappers/KnowledgeBaseMapper.js';
import type { LinkAuditInput } from '../models/LinkAuditInput.js';
import type { LinkAuditOutput } from '../models/LinkAuditOutput.js';
import { LinkService } from '../services/LinkService.js';

@Injectable()
@Scope(ProviderScope.SINGLETON)
export class LinkAuditHandler {
    public constructor(
        private readonly links: LinkService,
        private readonly mapper: KnowledgeBaseMapper
    ) {}

    /** One list out of the link graph of the endpoint's own knowledge base. */
    public async execute(input: LinkAuditInput): Promise<LinkAuditOutput> {
        return this.mapper.toLinkAudit(await this.links.graph(), input.kind, input.mode);
    }
}
