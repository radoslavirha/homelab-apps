import type { Skill, SkillReadResult } from '@modelcontextprotocol/server/ext/skills';
import { CommonUtils, MappingUtils } from '@radoslavirha/utils';
import { Injectable, ProviderScope, Scope } from '@tsed/di';
import type { SkillDTO } from '../endpoints/knowledge-base-api/dto/SkillDTO.js';
import type { SkillFileResponseDTO } from '../endpoints/knowledge-base-api/dto/SkillFileResponseDTO.js';

const SCHEME = 'skill://';

/** Maps between knowledge-base-api's skills and the MCP Skills extension's entries and `skill://` URIs. */
@Injectable()
@Scope(ProviderScope.SINGLETON)
export class SkillMapper extends MappingUtils {
    public toSkill(skill: SkillDTO): Skill {
        return {
            uri: this.toUri(`${skill.path}/SKILL.md`),
            frontmatter: skill.frontmatter as Skill['frontmatter'],
            resources: skill.resources.map((resource) => ({ uri: this.toUri(resource.path), digest: resource.digest, size: resource.size }))
        };
    }

    public toContents(file: SkillFileResponseDTO): SkillReadResult {
        if (CommonUtils.isNull(file.blob)) {
            return { text: file.text as string };
        }

        return { bytes: Buffer.from(file.blob, 'base64') };
    }

    /** `writing-specs/SKILL.md` → `skill://writing-specs/SKILL.md`. */
    public toUri(path: string): string {
        return `${SCHEME}${path.split('/').map(encodeURIComponent).join('/')}`;
    }

    /** The path in the skills folder behind a `skill://` URI. */
    public toPath(uri: string): string {
        return uri.slice(SCHEME.length).split('/').map(decodeURIComponent).join('/');
    }
}
