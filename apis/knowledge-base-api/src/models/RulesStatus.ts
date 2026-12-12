import { AdditionalProperties, CollectionOf, Description, Required } from '@tsed/schema';
import { RulesErrorStatus } from './RulesErrorStatus.js';
import { RulesMappingStatus } from './RulesMappingStatus.js';

@Description('The rules a knowledge base\'s repository holds at the indexed revision: `.ok/config.yml` (`contentRules.frontmatter`) and the JSON Schema files it names. Read, not yet applied to documents.')
@AdditionalProperties(false)
export class RulesStatus {
    @Description('The revision the rules were read at (git: the commit SHA).')
    @Required()
    public commit: string;

    @Description('Whether the repository holds `.ok/config.yml` at that revision; without it there are no rules.')
    @Required()
    public config: boolean;

    @Description('`contentRules.frontmatter.enabled`, `false` when unset.')
    @Required()
    public enabled: boolean;

    @Description('Every well-formed schema mapping, in the order written.')
    @Required()
    @CollectionOf(RulesMappingStatus)
    public mappings: RulesMappingStatus[];

    @Description('What could not be read: a broken config, a malformed mapping, a missing or unparseable schema file. Empty when all is well.')
    @Required()
    @CollectionOf(RulesErrorStatus)
    public errors: RulesErrorStatus[];
}
