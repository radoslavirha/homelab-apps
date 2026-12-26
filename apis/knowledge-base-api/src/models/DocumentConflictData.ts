import { NullableOf } from '@radoslavirha/tsed-common';
import { AdditionalProperties, Description, Required } from '@tsed/schema';
import { CurrentDocument } from './CurrentDocument.js';

@Description('What a caller needs to repeat a refused write.')
@AdditionalProperties(false)
export class DocumentConflictData {
    @Description('The document to apply the change to. null when the source refused a create though it holds no such document: try again.')
    @Required()
    @NullableOf(CurrentDocument)
    public current: CurrentDocument | null;
}
