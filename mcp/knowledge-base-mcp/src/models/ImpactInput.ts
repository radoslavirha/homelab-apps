import { CollectionOf, Description, MaxItems, MinItems, MinLength, Property, Required } from '@tsed/schema';

export class ImpactInput {
    @Description('The ids (paths, without a `#section`) of the documents you plan to change, as a `search` hit or a `list` entry gave them. Pass all documents of one change together.')
    @Required()
    @CollectionOf(String)
    @MinLength(1)
    @MinItems(1)
    @MaxItems(100)
    public ids: string[];

    @Description('When true, each dependent also carries `metadata` (frontmatter as written), for example to tell a retired document from a current one. Default false.')
    @Property(Boolean)
    public metadata?: boolean;
}
