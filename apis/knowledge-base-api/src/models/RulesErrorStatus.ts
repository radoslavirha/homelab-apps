import { AdditionalProperties, Description, Example, Required } from '@tsed/schema';

@Description('A part of a knowledge base\'s rules that could not be read.')
@AdditionalProperties(false)
export class RulesErrorStatus {
    @Description('The file it is in, relative to the repository root.')
    @Required()
    @Example('.ok/config.yml')
    public file: string;

    @Required()
    @Example('contentRules.frontmatter.schemas[1]: ✖ Invalid input: expected string, received undefined   → at file')
    public message: string;
}
