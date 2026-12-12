import { Description, Property, Required } from '@tsed/schema';

@Description('The document was deleted; the source\'s history keeps it.')
export class DeleteOutput {
    @Required()
    @Property()
    public id: string;

    @Description('The change the delete made (git: the commit SHA).')
    @Required()
    @Property()
    public commit: string;
}
