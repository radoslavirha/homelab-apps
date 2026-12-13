import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { KnowledgeBaseMapper } from '../mappers/KnowledgeBaseMapper.js';
import type { KnowledgeBasesGetResponse } from '../models/KnowledgeBasesGetResponse.js';
import { KnowledgeBaseAccessService } from '../services/KnowledgeBaseAccessService.js';
import { KnowledgeBaseIdService } from '../services/KnowledgeBaseIdService.js';
import { KnowledgeBaseSettingsService } from '../services/KnowledgeBaseSettingsService.js';
import { SourceAdapterFactory } from '../sources/SourceAdapterFactory.js';

@Injectable()
@Scope(ProviderScope.SINGLETON)
export class KnowledgeBasesGetHandler {
    public constructor(
        private readonly access: KnowledgeBaseAccessService,
        private readonly ids: KnowledgeBaseIdService,
        private readonly settings: KnowledgeBaseSettingsService,
        private readonly sources: SourceAdapterFactory,
        private readonly mapper: KnowledgeBaseMapper
    ) {}

    /** The served knowledge bases the caller reads. */
    public async execute(): Promise<KnowledgeBasesGetResponse> {
        const served = await this.access.serving(undefined);

        return this.mapper.toResponse(await Promise.all(served.map(async (config) => {
            const source = this.sources.get(config);
            const settings = await this.settings.require(config);

            return {
                config,
                linkId: await this.ids.require(config),
                level: this.access.level(config),
                roots: source.roots?.(settings) ?? {},
                layout: settings.layout,
                repository: await source.repository?.() ?? null
            };
        })));
    }
}
