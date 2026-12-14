import { isUtf8 } from 'node:buffer';
import { CommonUtils, MappingUtils } from '@radoslavirha/utils';
import { Injectable, ProviderScope, Scope } from '@tsed/di';
import type { KnowledgeBaseConfig } from '../models/config/KnowledgeBaseConfig.js';
import { SkillResource } from '../models/SkillResource.js';
import { SkillsFileGetResponse } from '../models/SkillsFileGetResponse.js';
import { SkillsGetResponse } from '../models/SkillsGetResponse.js';
import { SkillSummary } from '../models/SkillSummary.js';
import type { Skill, SkillFileContent } from '../services/SkillService.js';

/** The skills read from a knowledge base's source, to `GET /skills` and `GET /skills/file`. */
@Injectable()
@Scope(ProviderScope.SINGLETON)
export class SkillMapper extends MappingUtils {
    public toResponse(kb: KnowledgeBaseConfig, revision: string, skills: readonly Skill[]): SkillsGetResponse {
        return CommonUtils.buildModelStrict(SkillsGetResponse, {
            kb: kb.id,
            revision,
            skills: skills.map((skill) => CommonUtils.buildModelStrict(SkillSummary, {
                path: skill.path,
                name: skill.name,
                description: skill.description,
                frontmatter: skill.frontmatter,
                resources: skill.files.map((file) => CommonUtils.buildModelStrict(SkillResource, {
                    path: file.path,
                    size: file.size,
                    digest: file.digest
                }))
            }))
        });
    }

    public toFileResponse(kb: KnowledgeBaseConfig, revision: string, file: SkillFileContent): SkillsFileGetResponse {
        const text = isUtf8(file.bytes);

        return CommonUtils.buildModelStrict(SkillsFileGetResponse, {
            kb: kb.id,
            revision,
            path: file.path,
            size: file.size,
            digest: file.digest,
            text: text ? file.bytes.toString('utf-8') : null,
            blob: text ? null : file.bytes.toString('base64')
        });
    }
}
