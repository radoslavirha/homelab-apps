import { type BaseLogger, Logger } from '@radoslavirha/tsed-logger';
import { Inject, Injectable, ProviderScope, Scope } from '@tsed/di';
import { KnowledgeBaseMapper } from '../mappers/KnowledgeBaseMapper.js';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import type { KnowledgeBasesGetResponse } from '../models/KnowledgeBasesGetResponse.js';
import { KnowledgeBaseAccessService } from '../services/KnowledgeBaseAccessService.js';
import { KnowledgeBaseIdService } from '../services/KnowledgeBaseIdService.js';
import { KnowledgeBaseSettingsService } from '../services/KnowledgeBaseSettingsService.js';
import type { SourceAdapter } from '../sources/SourceAdapter.js';
import { SourceAdapterFactory } from '../sources/SourceAdapterFactory.js';
import type { SourceRepository } from '../sources/SourceRepository.js';

@Injectable()
@Scope(ProviderScope.SINGLETON)
export class KnowledgeBasesGetHandler {
    private readonly log: BaseLogger;

    public constructor(
        private readonly access: KnowledgeBaseAccessService,
        private readonly ids: KnowledgeBaseIdService,
        private readonly settings: KnowledgeBaseSettingsService,
        private readonly sources: SourceAdapterFactory,
        private readonly mapper: KnowledgeBaseMapper,
        @Inject(Logger) logger: Logger
    ) {
        this.log = logger.child('KNOWLEDGE_BASES');
    }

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
                repository: await this.repository(config, source)
            };
        })));
    }

    /** `null` also when the lookup fails: the listing and the indexed documents do not depend on it. */
    private async repository(config: KnowledgeBaseConfig, source: SourceAdapter): Promise<SourceRepository | null> {
        try {
            return await source.repository?.() ?? null;
        } catch (error) {
            this.log.warn('Knowledge base repository could not be looked up; it is listed without it.', {
                event: 'KB_REPOSITORY_UNREADABLE',
                knowledgeBase: config.id,
                error: error instanceof Error ? error.message : String(error)
            });

            return null;
        }
    }
}
