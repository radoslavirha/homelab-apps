import { AdditionalProperties, CollectionOf, Description, Example, Required } from '@tsed/schema';

@Description('One frontmatter schema mapping of a knowledge base\'s `.ok/config.yml`.')
@AdditionalProperties(false)
export class RulesMappingStatus {
    @Description('The JSON Schema file, relative to the repository root.')
    @Required()
    @Example('.ok/schemas/spec.schema.json')
    public file: string;

    @Description('Globs over content-relative paths without extension; a leading `!` excludes. Empty means every document.')
    @Required()
    @CollectionOf(String)
    @Example(['specs/**', '!**/index'])
    public appliesTo: string[];

    @Description('`false` when the mapping is parked.')
    @Required()
    public enabled: boolean;

    @Description('Whether the schema file was read, parsed and accepted by the validator, so it validates; when not, `errors` says why.')
    @Required()
    public loaded: boolean;
}
