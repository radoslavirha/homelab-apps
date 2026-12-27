import type { DocumentsGraphGetResponseDTO } from '../api/dto/DocumentsGraphGetResponseDTO.js';
import type { GraphNodeDTO } from '../api/dto/GraphNodeDTO.js';
import type { KnowledgeBasesGetResponseDTO } from '../api/dto/KnowledgeBasesGetResponseDTO.js';
import type { KnowledgeBaseSummaryDTO } from '../api/dto/KnowledgeBaseSummaryDTO.js';
import type { DocumentsFacetsGetResponseDTO } from '../api/dto/DocumentsFacetsGetResponseDTO.js';
import type { Facet } from '../model/Facet.js';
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

    public toFacets(response: DocumentsFacetsGetResponseDTO): Facet[] {
        return response.facets.map(dto => ({
            source: dto.source,
            key: dto.key,
            distinct: dto.distinct,
            // The API refuses a filter with a blank value, so none is offered.
            values: dto.values?.map(({ value }) => value).filter(value => value.trim() !== '')
        }));
    }

    private toKnowledgeBase(dto: KnowledgeBaseSummaryDTO): KnowledgeBase {
        return {
            id: dto.id,
            linkId: dto.linkId,
            level: dto.level,
            layout: dto.layout,
            source: dto.source,
            git: dto.git === undefined
                ? undefined
                : { webUrl: dto.git.webUrl, branch: dto.git.branch, contentRoot: dto.git.contentRoot }
        };
    }

    private toNode(dto: GraphNodeDTO): GraphNode {
        return {
            id: dto.id,
            kind: dto.kind,
            kb: dto.kb,
            docId: dto.docId,
            title: dto.title ?? undefined,
            in: dto.in,
            out: dto.out,
            external: dto.external,
            reason: dto.reason,
            metadata: dto.metadata,
            computed: dto.computed
        };
    }
}
