import { Description, MinLength, Property, Required } from '@tsed/schema';

export class LinksInput {
    @Description('The document id (its path, without a `#section`), as a search hit or a `list` entry gave it.')
    @Required()
    @MinLength(1)
    public id: string;

    @Description('When true, each link also carries `metadata` (frontmatter as written) and `computed` of the document behind it. Default false: links carry ids and `title` only.')
    @Property(Boolean)
    public metadata?: boolean;
}
