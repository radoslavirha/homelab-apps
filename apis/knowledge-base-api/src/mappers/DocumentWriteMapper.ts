import { CommonUtils, MappingUtils } from '@radoslavirha/utils';
import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { CurrentDocument } from '../models/CurrentDocument.js';
import { DocumentConflictData } from '../models/DocumentConflictData.js';
import { DocumentsDeleteResponse } from '../models/DocumentsDeleteResponse.js';
import { DocumentsPutResponse } from '../models/DocumentsPutResponse.js';
import type { SourceDeleteResult, SourceFile, SourceWriteResult } from '../sources/SourceWriter.js';

/** What a write left or found in the source, to what the write routes answer. */
@Injectable()
@Scope(ProviderScope.SINGLETON)
export class DocumentWriteMapper extends MappingUtils {
    public toDocumentsPutResponse(id: string, result: SourceWriteResult): DocumentsPutResponse {
        return CommonUtils.buildModelStrict(DocumentsPutResponse, { id, version: result.version, commit: result.revision });
    }

    public toDocumentsDeleteResponse(id: string, result: SourceDeleteResult): DocumentsDeleteResponse {
        return CommonUtils.buildModelStrict(DocumentsDeleteResponse, { id, commit: result.revision });
    }

    /** `current` is the document a refused write found, or `null` when the source holds none. */
    public toDocumentConflictData(current: SourceFile | null): DocumentConflictData {
        return CommonUtils.buildModelStrict(DocumentConflictData, {
            current: CommonUtils.isNull(current)
                ? null
                : CommonUtils.buildModelStrict(CurrentDocument, { content: current.content, version: current.version })
        });
    }
}
