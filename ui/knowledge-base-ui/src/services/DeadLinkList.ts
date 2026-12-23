import type { DeadLink } from '../model/DeadLink.js';
import type { GraphModel } from '../model/GraphModel.js';

/** The links of the graph that lead to a `missing` node, ordered by source and then target. */
export class DeadLinkList {
    public collect(model: GraphModel): DeadLink[] {
        const nodes = new Map(model.nodes.map(node => [node.id, node]));
        return model.edges
            .flatMap(edge => {
                const source = nodes.get(edge.source);
                const target = nodes.get(edge.target);
                if (source === undefined || target?.kind !== 'missing') return [];
                return [{ source, target, reason: target.reason }];
            })
            .sort((a, b) => a.source.id.localeCompare(b.source.id) || a.target.id.localeCompare(b.target.id));
    }
}
