import { AdditionalProperties, Description, MinLength, Required } from '@tsed/schema';

@Description('A document as its source holds it now, not as indexed.')
@AdditionalProperties(false)
export class CurrentDocument {
    @Description('The whole document as text, frontmatter included.')
    @Required()
    @MinLength(0)
    public content: string;

    @Description('What the next rewrite or delete passes as `version`.')
    @Required()
    public version: string;
}
