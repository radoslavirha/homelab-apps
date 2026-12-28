import { Description, Integer, Max, Min, MinLength, Property } from '@tsed/schema';

export class ListInput {
    @Description('Metadata filter, as for `search`: `key:value` pairs separated by commas, a repeated key meaning "or", different keys "and". Values are compared exactly, case-sensitive. E.g. `type:spec,status:draft`.')
    @Property()
    public filter?: string;

    @Description('Only documents whose id starts with this, e.g. a folder with its trailing `/`: `<folder>/`.')
    @Property()
    public prefix?: string;

    @Description('`nextCursor` of the previous page, as it was returned. Leave it out for the first page.')
    @MinLength(1)
    @Property()
    public cursor?: string;

    @Description('Documents per page. Leave it out for the default of 100.')
    @Integer()
    @Min(1)
    @Max(500)
    public limit?: number;

    @Description('When true, each entry also carries `version`, `url`, `metadata` (frontmatter as written) and `computed` (derived from the path). Default false: entries are `id` and `title` only.')
    @Property(Boolean)
    public metadata?: boolean;
}
