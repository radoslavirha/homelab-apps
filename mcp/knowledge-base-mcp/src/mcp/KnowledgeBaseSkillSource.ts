import type { Skill, SkillReadResult, SkillSource } from '@modelcontextprotocol/server/ext/skills';
import { CommonUtils } from '@radoslavirha/utils';
import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { SkillFileQueryDTO } from '../endpoints/knowledge-base-api/dto/SkillFileQueryDTO.js';
import { SkillsQueryDTO } from '../endpoints/knowledge-base-api/dto/SkillsQueryDTO.js';
import { KnowledgeBaseApiEndpoint } from '../endpoints/knowledge-base-api/KnowledgeBaseApiEndpoint.js';
import { SkillMapper } from '../mappers/SkillMapper.js';
import { KnowledgeBaseRole } from '../models/config/KnowledgeBaseRole.enum.js';
import { McpEndpointService } from '../services/McpEndpointService.js';

/**
 * The skills of the knowledge base behind the MCP endpoint being called, read from knowledge-base-api.
 * Like the reading tools: the endpoint names the KB, the caller needs its reader role, and the API
 * is called as this server, never with the caller's token.
 */
@Injectable()
@Scope(ProviderScope.SINGLETON)
export class KnowledgeBaseSkillSource implements SkillSource {
    public constructor(
        private readonly api: KnowledgeBaseApiEndpoint,
        private readonly mapper: SkillMapper,
        private readonly endpoint: McpEndpointService
    ) {}

    public async list(): Promise<{ skills: Skill[] }> {
        this.endpoint.requireRole(KnowledgeBaseRole.Reader);

        const response = await this.api.skills(CommonUtils.buildModelStrict(SkillsQueryDTO, { kb: this.endpoint.knowledgeBase() }));

        return { skills: response.skills.map((skill) => this.mapper.toSkill(skill)) };
    }

    public async get(uri: string): Promise<Skill | undefined> {
        const { skills } = await this.list();

        return skills.find((skill) => skill.uri === uri);
    }

    /** Only a file a skill lists is read; anything else is no resource. */
    public async read(uri: string): Promise<SkillReadResult | undefined> {
        const { skills } = await this.list();
        const listed = skills.some((skill) => skill.resources !== 'dynamic' && skill.resources.some((resource) => resource.uri === uri));

        if (!listed) {
            return undefined;
        }

        const file = await this.api.skillFile(CommonUtils.buildModelStrict(SkillFileQueryDTO, {
            kb: this.endpoint.knowledgeBase(),
            path: this.mapper.toPath(uri)
        }));

        return this.mapper.toContents(file);
    }
}
