import { AdditionalProperties, Description, Example, Required } from '@tsed/schema';

@Description('The document was deleted in one change (git: one commit).')
@AdditionalProperties(false)
export class DocumentsDeleteResponse {
    @Required()
    @Example('content/notes/2026-10-20-mistaken-note.md')
    public id: string;

    @Description('The change the delete made (git: the commit SHA).')
    @Required()
    public commit: string;
}
