import type { KnowledgeBaseSummaryDTO } from './KnowledgeBaseSummaryDTO.js';

/** `GET /knowledge-bases` */
export interface KnowledgeBasesGetResponseDTO {
    knowledgeBases: KnowledgeBaseSummaryDTO[];
}
