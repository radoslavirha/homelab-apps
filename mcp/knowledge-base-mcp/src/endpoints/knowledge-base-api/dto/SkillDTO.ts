import { AdditionalProperties, CollectionOf, Property } from '@tsed/schema';
import { SkillResourceDTO } from './SkillResourceDTO.js';

/** One skill of `GET /skills`. */
@AdditionalProperties(false)
export class SkillDTO {
    /** The skill's folder inside the skills folder. */
    @Property() public path: string;
    @Property() public name: string;
    @Property() public description: string;
    /** The header of `SKILL.md`, as written. */
    @Property(Object) public frontmatter: Record<string, unknown>;
    @CollectionOf(SkillResourceDTO) public resources: SkillResourceDTO[];
}
