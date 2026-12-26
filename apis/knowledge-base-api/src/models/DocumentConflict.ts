import { Conflict } from '@tsed/exceptions';
import { Required } from '@tsed/schema';
import { DocumentConflictData } from './DocumentConflictData.js';

/** The `409` of a write the source refused, with the document as the source holds it now. */
export class DocumentConflict extends Conflict {
    @Required()
    public data: DocumentConflictData;

    public constructor(message: string, data: DocumentConflictData) {
        super(message);
        this.data = data;
    }
}
