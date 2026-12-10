import type { DocumentsGraphGetResponseDTO } from '../api/dto/DocumentsGraphGetResponseDTO.js';
import type { GraphNodeDTO } from '../api/dto/GraphNodeDTO.js';
import type { KnowledgeBasesGetResponseDTO } from '../api/dto/KnowledgeBasesGetResponseDTO.js';
import type { KnowledgeBaseSummaryDTO } from '../api/dto/KnowledgeBaseSummaryDTO.js';
import type { GraphModel } from '../model/GraphModel.js';
import type { GraphNode } from '../model/GraphNode.js';
import type { KnowledgeBase } from '../model/KnowledgeBase.js';

/** Builds the UI's model from the API's responses. A wire `null` is unset in the model. */
export class GraphModelMapper {
    public toModel(knowledgeBases: KnowledgeBasesGetResponseDTO, graph: DocumentsGraphGetResponseDTO): GraphModel {
        return {
            knowledgeBases: knowledgeBases.knowledgeBases.map(dto => this.toKnowledgeBase(dto)),
            nodes: graph.nodes.map(dto => this.toNode(dto)),
            edges: graph.links.map(({ source, target, count }) => ({ source, target, count }))
        };
    }

    private toKnowledgeBase(dto: KnowledgeBaseSummaryDTO): KnowledgeBase {
        return {
            id: dto.id,
            linkId: dto.linkId,
            level: dto.level,
            repository: dto.repository ?? undefined,
            branch: dto.branch ?? undefined,
            contentRoot: dto.contentRoot ?? undefined,
            mirrorRoot: dto.mirrorRoot ?? undefined,
            webUrl: dto.webUrl ?? undefined
        };
    }

    private toNode(dto: GraphNodeDTO): GraphNode {
        return {
            id: dto.id,
            kind: dto.kind,
            kb: dto.kb,
            docId: dto.docId,
            path: dto.path,
            title: dto.title ?? undefined,
            type: dto.type ?? undefined,
            area: dto.area ?? undefined,
            in: dto.in,
            out: dto.out,
            external: dto.external,
            reason: dto.reason,
            metadata: dto.metadata,
            computed: dto.computed
        };
    }
}
