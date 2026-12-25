import { Injectable, ProviderScope, Scope } from '@tsed/di';
import { DocumentWriteMapper } from '../mappers/DocumentWriteMapper.js';
import type { DocumentsPutRequest } from '../models/DocumentsPutRequest.js';
import type { DocumentsPutResponse } from '../models/DocumentsPutResponse.js';
import { DocumentValidationService } from '../services/DocumentValidationService.js';
import { DocumentWriteService } from '../services/DocumentWriteService.js';
import { FrontmatterRulesService } from '../services/FrontmatterRulesService.js';
import { FrontmatterService } from '../services/FrontmatterService.js';
import { KnowledgeBaseRole } from '../models/config/KnowledgeBaseRole.enum.js';
import { KnowledgeBaseAccessService } from '../services/KnowledgeBaseAccessService.js';
import { KnowledgeBaseSettingsService } from '../services/KnowledgeBaseSettingsService.js';
import { OnBehalfOfService } from '../services/OnBehalfOfService.js';

@Injectable()
@Scope(ProviderScope.SINGLETON)
export class DocumentsPutHandler {
    public constructor(
        private readonly access: KnowledgeBaseAccessService,
        private readonly author: OnBehalfOfService,
        private readonly settings: KnowledgeBaseSettingsService,
        private readonly validation: DocumentValidationService,
        private readonly frontmatter: FrontmatterService,
        private readonly rules: FrontmatterRulesService,
        private readonly writes: DocumentWriteService,
        private readonly mapper: DocumentWriteMapper
    ) {}

    /**
     * Validates a whole document — the generic checks, then the KB's frontmatter schemas at the
     * source's head — and commits it: a create without `version`, a rewrite with it.
     */
    public async execute(request: DocumentsPutRequest, header: string | undefined): Promise<DocumentsPutResponse> {
        const onBehalfOf = this.author.resolve(header);
        const [kb] = await this.access.serving(request.kb, KnowledgeBaseRole.Editor);
        const settings = await this.settings.require(kb);
        const title = await this.validation.document(kb, settings, request.id, request.content);

        await this.validation.refuseSecrets(request.message ?? '', 'the message');
        await this.rules.check(kb, settings, request.id, this.frontmatter.parse(request.content).data);

        const result = await this.writes.write(kb, request.id, request.content, request.version ?? null, {
            onBehalfOf,
            subject: title,
            body: request.message
        });

        return this.mapper.toDocumentsPutResponse(request.id, result);
    }
}
