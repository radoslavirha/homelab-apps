import { CommonUtils } from '@radoslavirha/utils';
import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { NotFound } from '@tsed/exceptions';
import { SkillMapper } from '../mappers/SkillMapper.js';
import type { SkillsFileGetResponse } from '../models/SkillsFileGetResponse.js';
import { KnowledgeBaseAccessService } from '../services/KnowledgeBaseAccessService.js';
import { KnowledgeBaseSettingsService } from '../services/KnowledgeBaseSettingsService.js';
import { SkillService } from '../services/SkillService.js';

@Injectable()
@Scope(ProviderScope.SINGLETON)
export class SkillsFileGetHandler {
    public constructor(
        private readonly access: KnowledgeBaseAccessService,
        private readonly settings: KnowledgeBaseSettingsService,
        private readonly skills: SkillService,
        private readonly mapper: SkillMapper
    ) {}

    public async execute(kb: string, path: string): Promise<SkillsFileGetResponse> {
        // One id (the route's pattern): an unknown and an unreadable KB answer the same 404.
        const [config] = await this.access.serving(kb);

        const current = await this.settings.current(config);
        const file = await this.skills.read(config, current, path);

        if (CommonUtils.isNull(file)) {
            throw new NotFound('Skill file not found.');
        }

        return this.mapper.toFileResponse(config, current.revision, file);
    }
}
