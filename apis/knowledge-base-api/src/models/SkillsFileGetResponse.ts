import { AdditionalProperties, Description, Example, Nullable, Required } from '@tsed/schema';

@Description('One file of a skill. A UTF-8 file comes as `text`, any other as `blob`; the other of the two is null.')
@AdditionalProperties(false)
export class SkillsFileGetResponse {
    @Required()
    @Example('development')
    public kb: string;

    @Description('The source revision it was read at.')
    @Required()
    public revision: string;

    @Required()
    @Example('writing-specs/SKILL.md')
    public path: string;

    @Required()
    @Example(512)
    public size: number;

    @Description('`sha256:` and the hex digest of the file\'s bytes.')
    @Required()
    public digest: string;

    @Required()
    @Nullable(String)
    public text: string | null;

    @Description('The bytes in base64.')
    @Required()
    @Nullable(String)
    public blob: string | null;
}
