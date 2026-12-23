import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { SkillMapper } from '../mappers/SkillMapper.js';
import type { SkillsGetResponse } from '../models/SkillsGetResponse.js';
import { KnowledgeBaseAccessService } from '../services/KnowledgeBaseAccessService.js';
import { KnowledgeBaseSettingsService } from '../services/KnowledgeBaseSettingsService.js';
import { SkillService } from '../services/SkillService.js';

@Injectable()
@Scope(ProviderScope.SINGLETON)
export class SkillsGetHandler {
    public constructor(
        private readonly access: KnowledgeBaseAccessService,
        private readonly settings: KnowledgeBaseSettingsService,
        private readonly skills: SkillService,
        private readonly mapper: SkillMapper
    ) {}

    public async execute(kb: string): Promise<SkillsGetResponse> {
        // One id (the route's pattern): an unknown and an unreadable KB answer the same 404.
        const [config] = await this.access.serving(kb);

        const current = await this.settings.current(config);

        return this.mapper.toResponse(config, current.revision, await this.skills.list(config, current));
    }
}
