import { AdditionalProperties, Nullable } from '@tsed/schema';
import { ErrorCurrentDocumentDTO } from './ErrorCurrentDocumentDTO.js';

/** What an error body carries besides its message: `current` on a refused write, `null` when the source holds no such document. */
@AdditionalProperties(false)
export class ErrorDataDTO {
    @Nullable(ErrorCurrentDocumentDTO) public current?: ErrorCurrentDocumentDTO | null;
}
