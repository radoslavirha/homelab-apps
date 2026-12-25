import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { DocumentWriteMapper } from '../mappers/DocumentWriteMapper.js';
import type { DocumentsDeleteRequest } from '../models/DocumentsDeleteRequest.js';
import type { DocumentsDeleteResponse } from '../models/DocumentsDeleteResponse.js';
import { DocumentValidationService } from '../services/DocumentValidationService.js';
import { DocumentWriteService } from '../services/DocumentWriteService.js';
import { KnowledgeBaseRole } from '../models/config/KnowledgeBaseRole.enum.js';
import { KnowledgeBaseAccessService } from '../services/KnowledgeBaseAccessService.js';
import { KnowledgeBaseSettingsService } from '../services/KnowledgeBaseSettingsService.js';
import { OnBehalfOfService } from '../services/OnBehalfOfService.js';

@Injectable()
@Scope(ProviderScope.SINGLETON)
export class DocumentsDeleteHandler {
    public constructor(
        private readonly access: KnowledgeBaseAccessService,
        private readonly author: OnBehalfOfService,
        private readonly settings: KnowledgeBaseSettingsService,
        private readonly validation: DocumentValidationService,
        private readonly writes: DocumentWriteService,
        private readonly mapper: DocumentWriteMapper
    ) {}

    /** Deletes a document its KB's rules let go, at the caller's version, the reason kept in the commit. */
    public async execute(request: DocumentsDeleteRequest, header: string | undefined): Promise<DocumentsDeleteResponse> {
        const onBehalfOf = this.author.resolve(header);
        const [kb] = await this.access.serving(request.kb, KnowledgeBaseRole.Editor);

        this.validation.deletable(kb, await this.settings.require(kb), request.id);
        await this.validation.refuseSecrets(request.reason, 'the reason');

        const result = await this.writes.delete(kb, request.id, request.version, {
            onBehalfOf,
            subject: `delete ${request.id}`,
            reason: request.reason
        });

        return this.mapper.toDocumentsDeleteResponse(request.id, result);
    }
}
