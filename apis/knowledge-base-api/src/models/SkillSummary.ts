import { AdditionalProperties, CollectionOf, Description, Example, Property, Required } from '@tsed/schema';
import { SkillResource } from './SkillResource.js';

@AdditionalProperties(false)
export class SkillSummary {
    @Description('The skill\'s folder inside the skills folder; its last segment is the name.')
    @Required()
    @Example('writing-specs')
    public path: string;

    @Required()
    @Example('writing-specs')
    public name: string;

    @Description('What the skill is for and when to use it.')
    @Required()
    @Example('Use when writing a spec for this knowledge base.')
    public description: string;

    @Description('The header of the skill\'s SKILL.md, every field as written.')
    @Required()
    @Property(Object)
    public frontmatter: Record<string, unknown>;

    @Description('Every file of the skill, SKILL.md included.')
    @Required()
    @CollectionOf(SkillResource)
    public resources: SkillResource[];
}
