import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { DocumentWriteMapper } from '../mappers/DocumentWriteMapper.js';
import type { DocumentsPutRequest } from '../models/DocumentsPutRequest.js';
import type { DocumentsPutResponse } from '../models/DocumentsPutResponse.js';
import { DocumentValidationService } from '../services/DocumentValidationService.js';
import { DocumentWriteService } from '../services/DocumentWriteService.js';
import { KnowledgeBaseRole } from '../models/config/KnowledgeBaseRole.enum.js';
import { KnowledgeBaseAccessService } from '../services/KnowledgeBaseAccessService.js';
import { OnBehalfOfService } from '../services/OnBehalfOfService.js';

@Injectable()
@Scope(ProviderScope.SINGLETON)
export class DocumentsPutHandler {
    public constructor(
        private readonly access: KnowledgeBaseAccessService,
        private readonly author: OnBehalfOfService,
        private readonly validation: DocumentValidationService,
        private readonly writes: DocumentWriteService,
        private readonly mapper: DocumentWriteMapper
    ) {}

    /** Validates a whole document by its KB's rules and commits it: a create without `version`, a rewrite with it. */
    public async execute(request: DocumentsPutRequest, header: string | undefined): Promise<DocumentsPutResponse> {
        const onBehalfOf = this.author.resolve(header);
        const [kb] = this.access.resolve(request.kb, KnowledgeBaseRole.Editor);
        const title = this.validation.document(kb, request.id, request.content);

        this.validation.refuseSecrets(request.message ?? '', 'the message');

        const result = await this.writes.write(kb, request.id, request.content, request.version ?? null, {
            onBehalfOf,
            subject: title,
            body: request.message
        });

        return this.mapper.toDocumentsPutResponse(request.id, result);
    }
}
