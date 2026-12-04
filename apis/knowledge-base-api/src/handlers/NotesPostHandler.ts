import { Injectable, ProviderScope, Scope } from '@tsed/di';
import type { NotesPostRequest } from '../models/NotesPostRequest.js';
import type { NotesPostResponse } from '../models/NotesPostResponse.js';
import { DocumentValidationService } from '../services/DocumentValidationService.js';
import { KnowledgeBaseRole } from '../models/config/KnowledgeBaseRole.enum.js';
import { KnowledgeBaseAccessService } from '../services/KnowledgeBaseAccessService.js';
import { OnBehalfOfService } from '../services/OnBehalfOfService.js';

@Injectable()
@Scope(ProviderScope.SINGLETON)
export class NotesPostHandler {
    public constructor(
        private readonly access: KnowledgeBaseAccessService,
        private readonly author: OnBehalfOfService,
        private readonly validation: DocumentValidationService
    ) {}

    /**
     * Refuses every note, after the same caller checks as any write: a KB without a content root
     * is read-only, and one with a content root takes notes through `PUT /documents`.
     */
    public async execute(request: NotesPostRequest, header: string | undefined): Promise<NotesPostResponse> {
        this.author.resolve(header);

        const [kb] = this.access.resolve(request.kb, KnowledgeBaseRole.Editor);

        return this.validation.refuseNote(kb);
    }
}
