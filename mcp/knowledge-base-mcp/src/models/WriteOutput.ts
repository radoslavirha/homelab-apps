import { Description, Property, Required } from '@tsed/schema';

@Description('The document was written.')
export class WriteOutput {
    @Required()
    @Property()
    public id: string;

    @Description('Its new version: pass it to the next write of this document. No need to `read` again.')
    @Required()
    @Property()
    public version: string;

    @Description('The change the write made (git: the commit SHA).')
    @Required()
    @Property()
    public commit: string;
}
