import type { GraphNode } from '../model/GraphNode.js';

/** One metadata or computed field of a node, named by its source and key. */
export interface NodeField {
    /** `metadata.<key>` or `computed.<key>`. */
    readonly name: string;
    readonly value: string;
}

/** The scalar `metadata` and `computed` fields of a node, as the panel and the tooltip show them. */
export class NodeFields {
    public entries(node: GraphNode): NodeField[] {
        return [...this.of('metadata', node.metadata), ...this.of('computed', node.computed)];
    }

    private of(source: string, fields: Readonly<Record<string, unknown>> | undefined): NodeField[] {
        return Object.entries(fields ?? {}).flatMap(([key, value]) =>
            ['string', 'number', 'boolean'].includes(typeof value) ? [{ name: `${source}.${key}`, value: String(value) }] : []
        );
    }
}
