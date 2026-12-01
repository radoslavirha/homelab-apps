import { CollectionOf, Description, Nullable, Required } from '@tsed/schema';
import { ListedDocument } from './ListedDocument.js';

@Description('One page of the matching documents, ordered by id.')
export class ListOutput {
    @Required()
    @CollectionOf(ListedDocument)
    public documents: ListedDocument[];

    @Description('Pass it as `cursor` for the next page; null on the last one.')
    @Nullable(String)
    public nextCursor: string | null;
}
