import { AdditionalProperties, Description, Example, Required } from '@tsed/schema';

/** One file of a skill, as the MCP Skills extension lists it. */
@AdditionalProperties(false)
export class SkillResource {
    @Description('The file inside the knowledge base\'s skills folder: what `GET /skills/file` takes.')
    @Required()
    @Example('writing-specs/SKILL.md')
    public path: string;

    @Description('In bytes.')
    @Required()
    @Example(512)
    public size: number;

    @Description('`sha256:` and the hex digest of the file\'s bytes.')
    @Required()
    @Example('sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855')
    public digest: string;
}
