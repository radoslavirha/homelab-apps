import { Description, Nullable, Property, Required } from '@tsed/schema';

@Description('One document of a graph list.')
export class GraphDocument {
    @Description('Document id (its path); pass it to `read` or `links`.')
    @Required()
    @Property()
    public id: string;

    @Nullable(String)
    public title: string | null;

    @Description('Its frontmatter `type`; null when it has none.')
    @Nullable(String)
    public type: string | null;
}
